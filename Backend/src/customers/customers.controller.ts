import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CreateNoteDto } from './dto/create-note.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('customers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id/customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @ApiOperation({ summary: 'Create a customer' })
  create(@Param('id') orgId: string, @Body() dto: CreateCustomerDto) {
    return this.customersService.create(orgId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List customers (optional ?search=name/email)' })
  findAll(@Param('id') orgId: string, @Query('search') search?: string) {
    return this.customersService.findAll(orgId, search);
  }

  @Get(':customerId')
  @ApiOperation({ summary: 'Get a customer' })
  findOne(@Param('id') orgId: string, @Param('customerId') customerId: string) {
    return this.customersService.findOne(orgId, customerId);
  }

  @Patch(':customerId')
  @ApiOperation({ summary: 'Update a customer' })
  update(
    @Param('id') orgId: string,
    @Param('customerId') customerId: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    return this.customersService.update(orgId, customerId, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  @Delete(':customerId')
  @ApiOperation({ summary: 'Delete a customer (OWNER/ADMIN/MANAGER only)' })
  remove(@Param('id') orgId: string, @Param('customerId') customerId: string) {
    return this.customersService.remove(orgId, customerId);
  }

  @Get(':customerId/timeline')
  @ApiOperation({ summary: 'Combined timeline of notes, activities, and meetings for this customer' })
  getTimeline(@Param('id') orgId: string, @Param('customerId') customerId: string) {
    return this.customersService.getTimeline(orgId, customerId);
  }

  @Post(':customerId/notes')
  @ApiOperation({ summary: 'Add a note to a customer' })
  addNote(
    @Param('id') orgId: string,
    @Param('customerId') customerId: string,
    @CurrentUser() user: any,
    @Body() dto: CreateNoteDto,
  ) {
    return this.customersService.addNote(orgId, customerId, user.id, dto);
  }
}
