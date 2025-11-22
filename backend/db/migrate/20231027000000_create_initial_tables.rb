class CreateInitialTables < ActiveRecord::Migration[7.1]
  def change
    create_table :users do |t|
      t.string :email
      t.string :password_digest
      t.timestamps
    end

    create_table :hospitals do |t|
      t.string :name
      t.string :address
      t.timestamps
    end

    create_table :departments do |t|
      t.string :name
      t.references :hospital, null: false, foreign_key: true
      t.timestamps
    end

    create_table :doctors do |t|
      t.string :name
      t.string :specialization
      t.references :department, null: false, foreign_key: true
      t.timestamps
    end

    create_table :patients do |t|
      t.string :name
      t.integer :age
      t.string :gender
      t.string :contact
      t.timestamps
    end

    create_table :appointments do |t|
      t.references :doctor, null: false, foreign_key: true
      t.references :patient, null: false, foreign_key: true
      t.datetime :date
      t.string :status
      t.timestamps
    end
  end
end
