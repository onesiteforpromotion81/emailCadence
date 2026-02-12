import { IsString, IsEmail } from 'class-validator';

export class CreateEnrollmentDto {
  @IsString()
  cadenceId!: string;

  @IsEmail({}, { message: 'Invalid contact email address' })
  contactEmail!: string;
}
