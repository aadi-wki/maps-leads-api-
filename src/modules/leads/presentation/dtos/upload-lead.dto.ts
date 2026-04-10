import { IsString, IsEmail, IsPhoneNumber, IsNumber, IsNotEmpty } from 'class-validator';

export class UploadLeadDto {
  @IsString()
  @IsNotEmpty()
  business_name: string;

  @IsPhoneNumber()
  @IsNotEmpty()
  phone: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  city: string;

  @IsString()
  @IsNotEmpty()
  category: string;

  @IsNumber()
  @IsNotEmpty()
  price: number;
}
