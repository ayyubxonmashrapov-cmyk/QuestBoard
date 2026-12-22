import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { env } from './core';


export class AppService {


  static async main() {
    const app = await NestFactory.create(AppModule);
    const PORT = env.PORT


    await app.listen(PORT, () => console.log("server is running on port:", PORT));
  }
}
