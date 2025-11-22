class Hospital < ApplicationRecord
  has_many :departments
  has_many :doctors, through: :departments
  validates :name, presence: true
  validates :address, presence: true
end
