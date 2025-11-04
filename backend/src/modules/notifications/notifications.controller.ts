import {
  Controller,
  Get,
  Patch,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  /**
   * GET /api/notifications
   * Busca notificações do usuário autenticado
   */
  @Get()
  async findAll(
    @CurrentUser() user: any,
    @Query('limit') limit?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : 50;
    return this.notificationsService.findByUser(user.sub, limitNum);
  }

  /**
   * GET /api/notifications/unread
   * Busca notificações não lidas
   */
  @Get('unread')
  async findUnread(@CurrentUser() user: any) {
    return this.notificationsService.findUnreadByUser(user.sub);
  }

  /**
   * GET /api/notifications/unread/count
   * Conta notificações não lidas
   */
  @Get('unread/count')
  async countUnread(@CurrentUser() user: any) {
    const count = await this.notificationsService.countUnread(user.sub);
    return { count };
  }

  /**
   * PATCH /api/notifications/:id/read
   * Marca notificação como lida
   */
  @Patch(':id/read')
  async markAsRead(@Param('id') id: string, @CurrentUser() user: any) {
    return this.notificationsService.markAsRead(id, user.sub);
  }

  /**
   * PATCH /api/notifications/read-all
   * Marca todas notificações como lidas
   */
  @Patch('read-all')
  async markAllAsRead(@CurrentUser() user: any) {
    await this.notificationsService.markAllAsRead(user.sub);
    return { success: true, message: 'Todas notificações marcadas como lidas' };
  }
}
