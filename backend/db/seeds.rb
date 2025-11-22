# Create User
User.create(email: 'admin@example.com', password: 'password')

# Create Hospital
hospital = Hospital.create(name: 'City Hospital', address: '123 Main St')

# Create Departments
cardiology = Department.create(name: 'Cardiology', hospital: hospital)
neurology = Department.create(name: 'Neurology', hospital: hospital)

# Create Doctors
dr_smith = Doctor.create(name: 'Dr. Smith', specialization: 'Cardiologist', department: cardiology)
dr_jones = Doctor.create(name: 'Dr. Jones', specialization: 'Neurologist', department: neurology)

# Create Patients
patient1 = Patient.create(name: 'John Doe', age: 30, gender: 'Male', contact: '555-0101')
patient2 = Patient.create(name: 'Jane Doe', age: 25, gender: 'Female', contact: '555-0102')

# Create Appointments
Appointment.create(doctor: dr_smith, patient: patient1, date: Time.now + 1.day, status: 'Scheduled')
Appointment.create(doctor: dr_jones, patient: patient2, date: Time.now + 2.days, status: 'Scheduled')
