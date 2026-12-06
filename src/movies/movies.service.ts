import { BadRequestException, Injectable } from '@nestjs/common';
import { MovieListDto, MovieListQueryDto } from './dto/movie-list.dto';
import { MoviesRepository } from './movies.repository';

@Injectable()
export class MoviesService {
  constructor(private readonly movies: MoviesRepository) {}

  async list({ page, limit }: MovieListQueryDto): Promise<MovieListDto> {
    const offset = (page - 1) * limit;
    if (!Number.isSafeInteger(offset)) throw new BadRequestException('Pagination offset is too large');

    const [items, total] = await this.movies.list(offset, limit);
    return { items, page, limit, total };
  }
}
