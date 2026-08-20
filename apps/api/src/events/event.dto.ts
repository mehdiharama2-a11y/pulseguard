import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsNumber, IsObject, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
export class CreateEventDto {
  @IsString() @MaxLength(128) idempotencyKey!: string;
  @IsIn(['transaction', 'error', 'latency', 'system']) type!: string;
  @IsString() @MaxLength(100) source!: string;
  @Type(() => Number) @IsNumber() @Min(0) latencyMs!: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(100) @Max(599) statusCode?: number;
  @IsOptional() @IsString() @MaxLength(2_000) message?: string;
  @IsOptional() @IsObject() metadata?: Record<string, unknown>;
  @IsDateString() occurredAt!: string;
}
