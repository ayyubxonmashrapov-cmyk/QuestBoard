
import { Module } from '@nestjs/common';
import { QuestsController } from './quest.controller';
import { QuestsService } from './quest.service';


@Module({
  controllers: [QuestsController],
  providers: [QuestsService],
  exports: [QuestsService],
})
export class QuestsModule {}
