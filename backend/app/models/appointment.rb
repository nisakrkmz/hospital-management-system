class Appointment < ApplicationRecord
  belongs_to :doctor
  belongs_to :patient
  validates :date, presence: true
  validates :status, presence: true
end
