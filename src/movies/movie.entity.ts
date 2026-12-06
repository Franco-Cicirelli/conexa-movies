import {
  Column, CreateDateColumn, DeleteDateColumn, Entity, PrimaryGeneratedColumn, Unique, UpdateDateColumn,
} from 'typeorm';

@Entity('movies')
@Unique('movies_swapi_uid_unique', ['swapiUid'])
export class Movie {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'varchar', length: 255 }) title!: string;
  @Column({ name: 'release_date', type: 'date', nullable: true }) releaseDate!: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) director!: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) producer!: string | null;
  @Column({ name: 'opening_crawl', type: 'text', nullable: true }) openingCrawl!: string | null;
  @Column({ name: 'episode_number', type: 'integer', nullable: true }) episodeNumber!: number | null;
  @Column({ name: 'swapi_uid', type: 'varchar', length: 64, nullable: true }) swapiUid!: string | null;
  @Column({ type: 'boolean', default: false }) customized!: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz' }) deletedAt!: Date | null;
}
