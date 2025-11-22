"use strict";

const buildIsoInput = (minutesFromNow = 0) => {
  const date = new Date();
  date.setMinutes(date.getMinutes() + minutesFromNow);
  return date.toISOString().slice(0, 16);
};

describe("Frontend endurance journey", () => {
  let departments;
  let doctors;
  let patients;
  let appointments;
  let doctorSeq;
  let patientSeq;
  let appointmentSeq;
  let specStartMs;

  const mark = (text) => {
    cy.then(() => {
      const seconds = ((Date.now() - specStartMs) / 1000).toFixed(3);
      return cy.task("logEvent", { text, timestamp: Number(seconds) });
    });
  };

  const resetData = () => {
    departments = [
      { id: 1, name: "Cardiology" },
      { id: 2, name: "Neurology" },
    ];

    doctors = [
      { id: 1, name: "Dr. Smith", specialization: "Cardiologist", department_id: 1, department: departments[0] },
      { id: 2, name: "Dr. Jones", specialization: "Neurologist", department_id: 2, department: departments[1] },
    ];

    patients = [
      { id: 1, name: "John Doe", age: 30, gender: "Male", contact: "555-0101" },
      { id: 2, name: "Jane Doe", age: 25, gender: "Female", contact: "555-0102" },
    ];

    appointments = [
      {
        id: 1,
        date: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        status: "Scheduled",
        doctor_id: 1,
        patient_id: 1,
        doctor: doctors[0],
        patient: patients[0],
      },
    ];

    doctorSeq = doctors.length + 1;
    patientSeq = patients.length + 1;
    appointmentSeq = appointments.length + 1;
  };

  const setupApiStubs = () => {
    cy.intercept("POST", "/api/v1/login", {
      statusCode: 200,
      body: { token: "fake-token", user: { id: 1, email: "admin@example.com" } },
    }).as("login");

    cy.intercept("GET", "/api/v1/departments", (req) => {
      req.reply({ statusCode: 200, body: departments });
    }).as("getDepartments");

    cy.intercept("GET", "/api/v1/doctors", (req) => {
      req.reply({ statusCode: 200, body: doctors });
    }).as("getDoctors");

    cy.intercept("GET", "/api/v1/patients", (req) => {
      req.reply({ statusCode: 200, body: patients });
    }).as("getPatients");

    cy.intercept("GET", "/api/v1/appointments", (req) => {
      req.reply({ statusCode: 200, body: appointments });
    }).as("getAppointments");

    cy.intercept("POST", "/api/v1/doctors", (req) => {
      const department = departments.find((dept) => String(dept.id) === String(req.body.department_id)) || departments[0];
      const newDoctor = {
        id: doctorSeq++,
        department_id: department.id,
        department,
        name: req.body.name,
        specialization: req.body.specialization,
      };
      doctors.push(newDoctor);
      req.reply({ statusCode: 201, body: newDoctor });
    }).as("createDoctor");

    cy.intercept("PUT", /\/api\/v1\/doctors\/\d+/, (req) => {
      const id = Number(req.url.split("/").pop());
      const index = doctors.findIndex((doctor) => doctor.id === id);
      if (index !== -1) {
        doctors[index] = { ...doctors[index], ...req.body };
      }
      req.reply({ statusCode: 200, body: doctors[index] });
    }).as("updateDoctor");

    cy.intercept("DELETE", /\/api\/v1\/doctors\/\d+/, (req) => {
      const id = Number(req.url.split("/").pop());
      doctors = doctors.filter((doctor) => doctor.id !== id);
      req.reply({ statusCode: 204, body: {} });
    }).as("deleteDoctor");

    cy.intercept("POST", "/api/v1/patients", (req) => {
      const newPatient = { id: patientSeq++, ...req.body };
      patients.push(newPatient);
      req.reply({ statusCode: 201, body: newPatient });
    }).as("createPatient");

    cy.intercept("PUT", /\/api\/v1\/patients\/\d+/, (req) => {
      const id = Number(req.url.split("/").pop());
      const index = patients.findIndex((patient) => patient.id === id);
      if (index !== -1) {
        patients[index] = { ...patients[index], ...req.body };
      }
      req.reply({ statusCode: 200, body: patients[index] });
    }).as("updatePatient");

    cy.intercept("DELETE", /\/api\/v1\/patients\/\d+/, (req) => {
      const id = Number(req.url.split("/").pop());
      patients = patients.filter((patient) => patient.id !== id);
      req.reply({ statusCode: 204, body: {} });
    }).as("deletePatient");

    cy.intercept("POST", "/api/v1/appointments", (req) => {
      const doctor = doctors.find((doc) => String(doc.id) === String(req.body.doctor_id)) || doctors[0];
      const patient = patients.find((pat) => String(pat.id) === String(req.body.patient_id)) || patients[0];
      const newAppointment = {
        id: appointmentSeq++,
        date: req.body.date || new Date().toISOString(),
        status: req.body.status || "Scheduled",
        doctor_id: doctor.id,
        patient_id: patient.id,
        doctor,
        patient,
      };
      appointments.push(newAppointment);
      req.reply({ statusCode: 201, body: newAppointment });
    }).as("createAppointment");

    cy.intercept("DELETE", /\/api\/v1\/appointments\/\d+/, (req) => {
      const id = Number(req.url.split("/").pop());
      appointments = appointments.filter((appointment) => appointment.id !== id);
      req.reply({ statusCode: 204, body: {} });
    }).as("deleteAppointment");
  };

  beforeEach(() => {
    resetData();
    setupApiStubs();
  });

  before(() => {
    specStartMs = Date.now();
    cy.task("clearEvents");
  });

  it("keeps core flows stable for at least 40 seconds", () => {
    const dwellMs = 5000; // dwell time per screen to accumulate duration
    const cycles = 2; // 2 cycles * 4 waits * 5s ~= 40s+

    cy.visit("/dashboard");
    cy.url().should("include", "/dashboard");
    cy.wait(["@getDoctors", "@getPatients", "@getAppointments"]);
    cy.contains("Total Doctors").parent().find("h3").invoke("text").should("match", /^\d+$/);
    cy.contains("Total Patients").parent().find("h3").invoke("text").should("match", /^\d+$/);
    mark("Dashboard metrikleri yüklendi");

    Cypress._.times(cycles, (cycleIndex) => {
      cy.then(() => {
        const doctorName = `Dr Endurance ${cycleIndex + 1}`;
        const patientName = `Patient ${cycleIndex + 1}`;

        cy.contains("Doctors").click();
        cy.wait("@getDoctors");
        cy.wait("@getDepartments");
        mark(`Doktor listesine geçtim, ${doctorName} ekleniyor`);

        cy.contains("Add Doctor").click();
        cy.get('input[placeholder="Dr. John Doe"]').clear().type(doctorName);
        cy.get('input[placeholder="Cardiology"]').clear().type("General Medicine");
        cy.get('select').select(String(departments[0].id));
        cy.contains("button", "Create Doctor").click();
        cy.wait("@createDoctor");
        cy.wait("@getDoctors");
        cy.contains(doctorName);
        cy.wait(dwellMs);

        cy.contains("Patients").click();
        cy.wait("@getPatients");
        mark(`Hasta listesine geçtim, ${patientName} ekleniyor`);
        cy.contains("Add Patient").click();
        cy.get('input[placeholder="Jane Doe"]').clear().type(patientName);
        cy.get('input[placeholder="30"]').clear().type("40");
        cy.get('select').contains("Male").should("exist");
        cy.get('select').select("Male");
        cy.get('input[placeholder="+1 234 567 890"]').clear().type("555-9999");
        cy.contains("button", "Create Patient").click();
        cy.wait("@createPatient");
        cy.wait("@getPatients");
        cy.contains(patientName);
        cy.wait(dwellMs);

        cy.contains("Appointments").click();
        cy.wait("@getAppointments");
        mark(`Randevu planlıyorum, ${doctorName} ile ${patientName}`);
        cy.contains("New Appointment").click();
        cy.get('input[type="datetime-local"]').clear().type(buildIsoInput(15 * (cycleIndex + 1)));
        cy.get('select').eq(0).select(String(doctors[0].id));
        cy.get('select').eq(1).select(String(patients[0].id));
        cy.contains("button", "Schedule").click();
        cy.wait("@createAppointment");
        cy.wait("@getAppointments");
        cy.contains("Scheduled");
        cy.wait(dwellMs);

        cy.contains("Dashboard").click();
        cy.wait(["@getDoctors", "@getPatients", "@getAppointments"]);
        cy.contains("Total Doctors").parent().find("h3").invoke("text").should("match", /^\d+$/);
        cy.contains("Total Patients").parent().find("h3").invoke("text").should("match", /^\d+$/);
        mark("Dashboard'a döndüm, sayılar kontrol edildi");
        cy.wait(dwellMs);
      });
    });

    mark("Tüm akış tamamlandı");
  });
});
