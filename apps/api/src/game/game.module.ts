import { Module } from '@nestjs/common';
import { GameGateway } from './game.gateway';
import { AiModule } from 'src/ai/ai.module';

@Module({
  imports: [AiModule],
  providers: [GameGateway],
})
export class GameModule {}
