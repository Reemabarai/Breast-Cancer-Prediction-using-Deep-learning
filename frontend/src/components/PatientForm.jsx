import React, { useState, useEffect, useRef } from "react";

function PatientForm({ onSubmit, reset }) {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [caseId, setCaseId] = useState("");

  const nameRef = useRef(null);

  // Generate Case ID on first load
  useEffect(() => {
    setCaseId("CASE-" + Date.now());
  }, []);

  // Reset form when parent triggers
  useEffect(() => {
    if (reset) {
      setName("");
      setAge("");
      setCaseId("CASE-" + Date.now());

      // focus cursor on Name field
      nameRef.current?.focus();
    }
  }, [reset]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ name, age, caseId });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-5 rounded-xl shadow mb-6 border"
    >
      <h2 className="text-lg font-bold mb-4">Patient Details</h2>

      <div className="grid grid-cols-2 gap-3">
        <input
          ref={nameRef}
          type="text"
          placeholder="Patient Name"
          className="border p-2 rounded focus:outline-none focus:ring-2 focus:ring-rose-400"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <input
          type="number"
          placeholder="Age"
          className="border p-2 rounded focus:outline-none focus:ring-2 focus:ring-rose-400"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          required
        />
      </div>

      <div className="mt-3 text-sm text-gray-600">
        <span className="font-medium">Case ID:</span> {caseId}
      </div>

      <button className="mt-4 w-full bg-rose-600 text-white py-2 rounded-lg font-semibold hover:bg-rose-700 transition">
        Save Patient
      </button>
    </form>
  );
}

export default PatientForm;