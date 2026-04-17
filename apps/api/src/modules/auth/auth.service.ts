import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.userModel.findOne({ email: dto.email.toLowerCase() });
    if (exists) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.userModel.create({
      email: dto.email.toLowerCase(),
      passwordHash,
      role: dto.role,
      branchId: dto.branchId,
      profile: { firstName: dto.firstName, lastName: dto.lastName },
    });

    return this.generateTokenPair(user);
  }

  async login(dto: LoginDto) {
    const user = await this.userModel.findOne({ email: dto.email.toLowerCase() });
    if (!user || !user.isActive) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    user.lastLogin = new Date();
    await user.save();

    return this.generateTokenPair(user);
  }

  async refresh(refreshToken: string) {
    let payload: JwtPayload;
    try {
      payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.userModel.findById(payload.sub);
    if (!user || !user.isActive) throw new UnauthorizedException('User not found');

    const tokenExists = await Promise.all(
      user.refreshTokens.map((t) => bcrypt.compare(refreshToken, t)),
    ).then((results) => results.some(Boolean));

    if (!tokenExists) throw new UnauthorizedException('Refresh token revoked');

    // Rotate: remove old, add new
    const filtered: string[] = [];
    for (const t of user.refreshTokens) {
      const match = await bcrypt.compare(refreshToken, t);
      if (!match) filtered.push(t);
    }
    user.refreshTokens = filtered;
    const tokens = await this.generateTokenPair(user);
    const newHash = await bcrypt.hash(tokens.refreshToken, 10);
    user.refreshTokens.push(newHash);
    await user.save();

    return tokens;
  }

  async logout(userId: string, refreshToken: string) {
    const user = await this.userModel.findById(userId);
    if (!user) return;

    const filtered: string[] = [];
    for (const t of user.refreshTokens) {
      const match = await bcrypt.compare(refreshToken, t);
      if (!match) filtered.push(t);
    }
    user.refreshTokens = filtered;
    await user.save();
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new UnauthorizedException();

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw new BadRequestException('Current password is incorrect');

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.refreshTokens = []; // invalidate all sessions
    await user.save();
  }

  private async generateTokenPair(user: UserDocument) {
    const payload: JwtPayload = {
      sub: (user._id as unknown as string).toString(),
      email: user.email,
      role: user.role,
      branchId: user.branchId,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get('JWT_ACCESS_EXPIRES_IN', '15m'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '7d'),
    });

    // Store hashed refresh token
    const hash = await bcrypt.hash(refreshToken, 10);
    await this.userModel.findByIdAndUpdate(user._id, {
      $push: { refreshTokens: hash },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        profile: user.profile,
        branchId: user.branchId,
      },
    };
  }
}
