
import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    UseGuards,
    ParseUUIDPipe,
} from '@nestjs/common';
import {
    ApiTags,
    ApiBearerAuth,
    ApiOperation,
    ApiResponse,
} from '@nestjs/swagger';

import { CreateQuestDto } from './dto/create-quest.dto';
import { UpdateQuestDto } from './dto/update-quest.dto';
import { QueryQuestDto } from './dto/query-quest.dto';
import { AuthGuard } from '../../common/guard/auth.guard';
import { QuestsService } from './quest.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';



@ApiTags('Quests')
@ApiBearerAuth()
@Controller('quests')
@UseGuards(AuthGuard)
export class QuestsController {
    constructor(
        private readonly questsService: QuestsService,
    ) { }

    @ApiOperation({ summary: 'Create a quest' })
    @ApiResponse({ status: 201, description: 'Quest created' })
    @Post()
    create(
        @CurrentUser('sub') userId: string,
        @Body() dto: CreateQuestDto,
    ) {
        return this.questsService.create(userId, dto);
    }

    @ApiOperation({ summary: 'Get all user quests' })
    @ApiResponse({ status: 200, description: 'Quests retrieved' })
    @Get()
    findAll(
        @CurrentUser('sub') userId: string,
        @Query() query: QueryQuestDto,
    ) {
        return this.questsService.findAll(userId, query);
    }
    @ApiOperation({ summary: 'Get quest by ID' })
    @Get(':id')
    findOne(
        @CurrentUser('sub') userId: string,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return this.questsService.findOne(userId, id);
    }
    @ApiOperation({ summary: 'Update quest' })
    @Patch(':id')
    update(
        @CurrentUser('sub') userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateQuestDto,
    ) {
        return this.questsService.update(userId, id, dto);
    }

    @ApiOperation({ summary: 'Delete quest' })
    @Delete(':id')
    remove(
        @CurrentUser('sub') userId: string,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return this.questsService.remove(userId, id);
    }

    @ApiOperation({ summary: 'Complete quest and receive XP' })
    @ApiResponse({ status: 200, description: 'Quest completed, 10 XP awarded' })
    @Post(':id/complete')
    complete(
        @CurrentUser('sub') userId: string,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return this.questsService.complete(userId, id);
    }
}
