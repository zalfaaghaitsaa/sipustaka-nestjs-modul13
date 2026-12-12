import { IsDateString, IsInt } from 'class-validator';

export class CreateLoanDto {
  @IsInt({ message: 'Id buku harus berupa angka' })
  book_id;

  @IsDateString({}, { message: 'Tanggal pinjam tidak valid (format YYYY-MM-DD)' })
  tanggal_pinjam;
}