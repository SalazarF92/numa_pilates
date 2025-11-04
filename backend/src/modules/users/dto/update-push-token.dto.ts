import { IsString, IsNotEmpty } from 'class-validator';

export class UpdatePushTokenDto {
  @IsString()
  @IsNotEmpty()
  expoPushToken: string;
}
