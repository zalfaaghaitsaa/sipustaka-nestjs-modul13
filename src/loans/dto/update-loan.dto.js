import { IsDateString, IsIn, IsOptional } from 'class-validator';

export class UpdateLoanDto {
  @IsOptional()
  @IsIn(['Dipinjam', 'Dikembalikan'], {
    message: 'Status harus Dipinjam atau Dikembalikan',
  })
  status;

  @IsOptional()
  @IsDateString({}, { message: 'Tanggal kembali tidak valid (format YYYY-MM-DD)' })
  tanggal_kembali;
}