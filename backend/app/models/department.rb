class Department < ApplicationRecord
  belongs_to :hospital
  has_many :doctors
  validates :name, presence: true
end
