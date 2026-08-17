import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsNumber, IsObject, IsOptional, IsString, Max, Min } from 'class-validator';
export class CreateEventDto {
  @IsString() idempotencyKey!: string;
  @IsIn(['transaction', 'error', 'latency', 'system']) type!: string;
  @IsString() source!: string;
  @Type(() => Number) @IsNumber() @Min(0) latencyMs!: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(100) @Max(599) statusCode?: number;
  @IsOptional() @IsString() message?: string;
  @IsOptional() @IsObject() metadata?: Record<string, unknown>;
  @IsDateString() occurredAt!: string;
}
