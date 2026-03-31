import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GameModule } from './game/game.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [GameModule, AiModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
