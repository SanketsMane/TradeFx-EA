import { IsBoolean } from 'class-validator';

/** Admin toggle: make this activation the public showcase, or clear it. */
export class ShowcaseToggleDto {
  @IsBoolean()
  on!: boolean;
}
