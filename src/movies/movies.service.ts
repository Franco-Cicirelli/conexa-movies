import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MovieDetailDto } from './dto/movie-detail.dto';
import { MovieListDto, MovieListQueryDto } from './dto/movie-list.dto';
import { MoviesRepository } from './movies.repository';
import { Movie } from './movie.entity';
import { CreateMovieDto } from './dto/create-movie.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';

@Injectable()
export class MoviesService {
  constructor(private readonly movies: MoviesRepository) {}

  async create(input: CreateMovieDto): Promise<MovieDetailDto> {
    return this.toDetail(await this.movies.create(input));
  }

  async detail(id: string): Promise<MovieDetailDto> {
    const movie = await this.movies.findActive(id);
    if (!movie) throw new NotFoundException('Movie not found');
    return this.toDetail(movie);
  }

  async delete(id: string): Promise<void> {
    if (!(await this.movies.deleteActive(id))) throw new NotFoundException('Movie not found');
  }

  async update(id: string, input: UpdateMovieDto): Promise<MovieDetailDto> {
    if (!Object.values(input).some((value) => value !== undefined)) {
      throw new BadRequestException('Provide at least one movie field');
    }
    const movie = await this.movies.updateActive(id, input);
    if (!movie) throw new NotFoundException('Movie not found');
    return this.toDetail(movie);
  }

  private toDetail(movie: Movie): MovieDetailDto {
    const { id, title, releaseDate, director, producer, openingCrawl, episodeNumber } = movie;
    return { id, title, releaseDate, director, producer, openingCrawl, episodeNumber };
  }

  async list({ page, limit }: MovieListQueryDto): Promise<MovieListDto> {
    const offset = (page - 1) * limit;
    if (!Number.isSafeInteger(offset)) throw new BadRequestException('Pagination offset is too large');

    const [items, total] = await this.movies.list(offset, limit);
    return { items, page, limit, total };
  }
}
