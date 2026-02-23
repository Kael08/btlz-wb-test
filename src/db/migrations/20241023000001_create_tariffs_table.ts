import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('tariffs', (table) => {
    table.increments('id').primary();
    table.date('date').notNullable();
    table.string('warehouse_name', 255).notNullable();
    table.decimal('box_delivery_base', 10, 2).notNullable();
    table.decimal('box_delivery_liter', 10, 2).notNullable();
    table.decimal('box_storage_base', 10, 2).notNullable();
    table.decimal('box_storage_liter', 10, 2).notNullable();
    table.decimal('coefficient', 10, 4).notNullable();
    table.timestamps(true, true);

    table.unique(['date', 'warehouse_name']);

    table.index('date');
    table.index('coefficient');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('tariffs');
}
