import * as bcrypt from 'bcrypt';
import { createHash, timingSafeEqual } from 'node:crypto';

export class Crypto {
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 9);
  }

  static async comparePassword(
    password: string,
    hash: string,
  ): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static hashToken(token: string): string {
    return createHash('sha256')
      .update(token)
      .digest('hex');
  }

  static compareToken(token: string, hash: string): boolean {
    const tokenHash = this.hashToken(token);

    const tokenBuffer = Buffer.from(tokenHash, 'hex');
    const hashBuffer = Buffer.from(hash, 'hex');

    return (
      tokenBuffer.length === hashBuffer.length &&
      timingSafeEqual(tokenBuffer, hashBuffer)
    );
  }
}