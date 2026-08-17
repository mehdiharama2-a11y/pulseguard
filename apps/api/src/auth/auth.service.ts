import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { DatabaseService } from '../prisma/database.service';
import { LoginDto } from './dto';

interface UserRow { id: string; organization_id: string; email: string; password_hash: string; role: string }
@Injectable()
export class AuthService {
  constructor(private readonly db: DatabaseService, private readonly jwt: JwtService) {}
  async login(dto: LoginDto) {
    const orgs = await this.db.systemQuery<{ id: string }>('SELECT id FROM organizations WHERE slug = $1', [dto.organizationSlug]);
    if (!orgs[0]) throw new UnauthorizedException('Invalid credentials');
    const users = await this.db.tenantTransaction(orgs[0].id, async (client) =>
      (await client.query<UserRow>('SELECT id, organization_id, email, password_hash, role FROM users WHERE email = $1', [dto.email])).rows,
    );
    const user = users[0];
    if (!user || !(await bcrypt.compare(dto.password, user.password_hash))) throw new UnauthorizedException('Invalid credentials');
    const accessToken = await this.jwt.signAsync({ sub: user.id, organizationId: user.organization_id, email: user.email, role: user.role });
    return { accessToken, user: { id: user.id, email: user.email, role: user.role, organizationId: user.organization_id } };
  }
}
