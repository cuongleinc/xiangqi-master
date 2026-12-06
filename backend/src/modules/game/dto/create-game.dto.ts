import { IsOptional, IsEnum, IsString, Length, Matches } from 'class-validator';

export class CreateGameDto {
  @IsOptional()
  @IsEnum(['novice', 'beginner', 'club', 'advanced', 'master', 'grandmaster'])
  difficulty?: string = 'club';
}

export class MakeMoveDto {
  @IsString()
  @Length(4, 4)
  @Matches(/^[a-i][0-9][a-i][0-9]$/)
  uci!: string;
}
