import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);
const toNumber = ({ value }) =>
  value === '' || value === null || value === undefined ? value : Number(value);

const TAHUN_SEKARANG = new Date().getFullYear();

export class UpdateBookDto {
  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'Judul harus berupa teks' })
  @IsNotEmpty({ message: 'Judul wajib diisi' })
  @MaxLength(200, { message: 'Judul maksimal 200 karakter' })
  judul;

  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'Penulis harus berupa teks' })
  @IsNotEmpty({ message: 'Penulis wajib diisi' })
  @MaxLength(150, { message: 'Penulis maksimal 150 karakter' })
  penulis;

  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'Penerbit harus berupa teks' })
  @IsNotEmpty({ message: 'Penerbit wajib diisi' })
  @MaxLength(150, { message: 'Penerbit maksimal 150 karakter' })
  penerbit;

  @IsOptional()
  @Transform(toNumber)
  @IsInt({ message: 'Tahun terbit harus berupa angka bulat' })
  @Min(1900, { message: 'Tahun terbit minimal 1900' })
  @Max(TAHUN_SEKARANG, { message: `Tahun terbit maksimal ${TAHUN_SEKARANG}` })
  tahun_terbit;

  @IsOptional()
  @Transform(toNumber)
  @IsInt({ message: 'Stok harus berupa angka bulat' })
  @Min(0, { message: 'Stok minimal 0' })
  stok;

  // Dikirim ReactJS saat mengubah buku (method spoofing)
  @IsOptional()
  @IsIn(['PATCH'])
  _method;

  // Bernilai '1' jika sampul lama ingin dihapus
  @IsOptional()
  @IsIn(['0', '1'])
  remove_cover;
}