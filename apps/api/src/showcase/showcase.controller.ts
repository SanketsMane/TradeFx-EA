import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { StatementQueryDto } from '../portal/dto/statement-query.dto';
import { ShowcaseService } from './showcase.service';

/**
 * Public performance showcase — no authentication. Everyone sees the one
 * admin-selected "house account": its live positions, P/L and trade history.
 */
@Controller('showcase')
export class ShowcaseController {
  constructor(private readonly showcase: ShowcaseService) {}

  @Public()
  @Get()
  summary() {
    return this.showcase.summary();
  }

  @Public()
  @Get('statement')
  statement(@Query() q: StatementQueryDto) {
    return this.showcase.statement(q.limit ?? 100, q.offset ?? 0);
  }
}
