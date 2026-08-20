import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';
export class LoginDto {
  @IsString() @MaxLength(64) @Matches(/^[a-z0-9][a-z0-9-]*$/) organizationSlug!: string;
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MinLength(8) @MaxLength(128) password!: string;
}
