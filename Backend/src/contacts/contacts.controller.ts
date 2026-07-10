import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { ContactsService } from './contacts.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('contacts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id/contacts')
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a contact' })
  create(@Param('id') orgId: string, @Body() dto: CreateContactDto) {
    return this.contactsService.create(orgId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List contacts (optional ?search=name/email)' })
  findAll(@Param('id') orgId: string, @Query('search') search?: string) {
    return this.contactsService.findAll(orgId, search);
  }

  @Get(':contactId')
  @ApiOperation({ summary: 'Get a contact' })
  findOne(@Param('id') orgId: string, @Param('contactId') contactId: string) {
    return this.contactsService.findOne(orgId, contactId);
  }

  @Patch(':contactId')
  @ApiOperation({ summary: 'Update a contact' })
  update(
    @Param('id') orgId: string,
    @Param('contactId') contactId: string,
    @Body() dto: UpdateContactDto,
  ) {
    return this.contactsService.update(orgId, contactId, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  @Delete(':contactId')
  @ApiOperation({ summary: 'Delete a contact (OWNER/ADMIN/MANAGER only)' })
  remove(@Param('id') orgId: string, @Param('contactId') contactId: string) {
    return this.contactsService.remove(orgId, contactId);
  }
}
