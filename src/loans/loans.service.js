import {
  Dependencies,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Book } from '../books/book.entity';
import { Loan } from './loan.entity';

// Tanggal hari ini berformat YYYY-MM-DD
function today() {
  return new Date().toLocaleDateString('sv-SE');
}

@Injectable()
@Dependencies(getRepositoryToken(Loan), getRepositoryToken(Book), ConfigService)
export class LoansService {
  constructor(loansRepository, booksRepository, config) {
    this.loansRepository = loansRepository;
    this.booksRepository = booksRepository;
    this.config = config;
  }

  // Bentuk data yang dibaca ReactJS (loan beserta objek book)
  toResponse(loan) {
    const appUrl = this.config.get('APP_URL') || 'http://localhost:3000';
    const book = loan.book;
    return {
      id: loan.id,
      user_id: loan.user_id,
      book_id: loan.book_id,
      tanggal_pinjam: loan.tanggal_pinjam,
      tanggal_kembali: loan.tanggal_kembali,
      status: loan.status,
      created_at: loan.created_at,
      updated_at: loan.updated_at,
      book: book
        ? {
            id: book.id,
            judul: book.judul,
            penulis: book.penulis,
            penerbit: book.penerbit,
            tahun_terbit: book.tahun_terbit,
            stok: book.stok,
            cover_name: book.cover_name,
            cover_url: book.cover_path
              ? `${appUrl}/api/books/${book.id}/cover`
              : null,
          }
        : null,
    };
  }

  // 404 jika tidak ada, 403 jika bukan milik user yang login
  async findOwned(id, userId) {
    const loan = await this.loansRepository.findOne({
      where: { id: Number(id) },
      relations: { book: true },
    });

    if (!loan) throw new NotFoundException('Peminjaman tidak ditemukan');

    if (loan.user_id !== Number(userId)) {
      throw new ForbiddenException(
        'Anda tidak memiliki izin untuk peminjaman ini',
      );
    }

    return loan;
  }

  async findAll(userId) {
    const loans = await this.loansRepository.find({
      where: { user_id: Number(userId) },
      relations: { book: true },
      order: { created_at: 'DESC' },
    });
    return loans.map((loan) => this.toResponse(loan));
  }

  async findOne(id, userId) {
    return this.toResponse(await this.findOwned(id, userId));
  }

  async create(data, userId) {
    const book = await this.booksRepository.findOne({
      where: { id: data.book_id },
    });

    if (!book) {
      throw new UnprocessableEntityException({
        message: 'Data yang dikirim tidak valid',
        errors: { book_id: ['Buku tidak ditemukan'] },
      });
    }

    if (book.stok < 1) {
      throw new UnprocessableEntityException({ message: 'Stok buku habis' });
    }

    // Stok berkurang saat buku dipinjam
    book.stok -= 1;
    await this.booksRepository.save(book);

    const loan = await this.loansRepository.save(
      this.loansRepository.create({
        user_id: Number(userId),
        book_id: book.id,
        tanggal_pinjam: data.tanggal_pinjam,
        status: 'Dipinjam',
      }),
    );

    loan.book = book;
    return this.toResponse(loan);
  }

  async update(id, data, userId) {
    const loan = await this.findOwned(id, userId);

    const statusLama = loan.status;
    const statusBaru = data.status ?? statusLama;

    if (statusLama === 'Dikembalikan' && statusBaru === 'Dipinjam') {
      throw new UnprocessableEntityException({
        message:
          'Peminjaman yang sudah dikembalikan tidak bisa dipinjam lagi',
      });
    }

    if (statusLama === 'Dipinjam' && statusBaru === 'Dikembalikan') {
      // Saat dikembalikan: stok bertambah, tanggal kembali diisi
      loan.book.stok += 1;
      await this.booksRepository.save(loan.book);
      loan.tanggal_kembali = data.tanggal_kembali ?? today();
    } else if (data.tanggal_kembali !== undefined) {
      loan.tanggal_kembali = data.tanggal_kembali;
    }

    loan.status = statusBaru;
    await this.loansRepository.save(loan);
    return this.toResponse(loan);
  }

  async remove(id, userId) {
    const loan = await this.findOwned(id, userId);

    // Jika masih dipinjam, stok dikembalikan dulu
    if (loan.status === 'Dipinjam') {
      loan.book.stok += 1;
      await this.booksRepository.save(loan.book);
    }

    await this.loansRepository.remove(loan);
    return { message: 'Peminjaman berhasil dihapus' };
  }
}