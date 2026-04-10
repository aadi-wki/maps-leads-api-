import { IsNumber, IsNotEmpty } from 'class-validator';

export class BuyLeadDto {
  @IsNumber()
  @IsNotEmpty()
  leadId: number;
}
