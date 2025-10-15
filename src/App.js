import React, { useState, useEffect } from 'react';
import { Activity, Heart, Pill, FileText, Download, AlertCircle, CheckCircle, User, Stethoscope, ClipboardCheck, TrendingUp } from 'lucide-react';

const PreoperativeAssessment = () => {
  const [activeTab, setActiveTab] = useState('demographics');
  const [formData, setFormData] = useState({
    patientName: '', mrn: '', dob: '', age: '', sex: '', height: '', weight: '', bmi: '',
    procedure: '', procedureType: '', surgeon: '', surgeryDate: '', asaClass: '', emergent: false,
    hypertension: false, cad: false, chf: false, arrhythmia: false, pacemaker: false, functionalCapacity: '',
    asthma: false, copd: false, osa: false, smokingStatus: '', ventilatorDependent: false, dyspnea: '',
    diabetes: false, diabetesType: '', steroidUse: false, thyroid: false, renalDisease: false, dialysis: false,
    liverDisease: false, ascites: false, bleedingDisorder: false, sepsis: false,
    medications: '', allergies: '', anticoagulants: false,
    stopBang: [], frailtyScore: '',
    hemoglobin: '', wbc: '', platelets: '', creatinine: '', glucose: '', albumin: '', inr: '', bun: '', sodium: '',
    functionalStatus: '', weightLoss: false, chemo: false,
    erasPreop: [], erasIntraop: [], erasPostop: [],
    optimizationPlan: '', referrals: '', clearance: ''
  });

  const [nsqipResults, setNsqipResults] = useState(null);

  const calculateBMI = (height, weight) => {
    if (height && weight) {
      const heightInMeters = height / 100;
      const bmi = (weight / (heightInMeters * heightInMeters)).toFixed(1);
      return bmi;
    }
    return '';
  };

  const calculateAge = (dob) => {
    if (dob) {
      const birthDate = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    }
    return '';
  };

  const handleInputChange = (field, value) => {
    const newData = { ...formData, [field]: value };

    if (field === 'height' || field === 'weight') {
      newData.bmi = calculateBMI(
        field === 'height' ? value : formData.height,
        field === 'weight' ? value : formData.weight
      );
    }

    if (field === 'dob') {
      newData.age = calculateAge(value);
    }

    setFormData(newData);
  };

  const toggleArrayField = (field, value) => {
    const current = formData[field] || [];
    const newArray = current.includes(value)
      ? current.filter(item => item !== value)
      : [...current, value];
    setFormData({ ...formData, [field]: newArray });
  };

  const calculateStopBang = () => {
    return (formData.stopBang || []).length;
  };

  const calculateNSQIPRisk = () => {
    let mortalityRisk = 0.5;
    let morbidityRisk = 5;

    if (formData.age > 80) { mortalityRisk += 2; morbidityRisk += 10; }
    else if (formData.age > 65) { mortalityRisk += 1; morbidityRisk += 5; }

    if (formData.asaClass === '4' || formData.asaClass === '5') { mortalityRisk += 5; morbidityRisk += 20; }
    else if (formData.asaClass === '3') { mortalityRisk += 2; morbidityRisk += 10; }

    if (formData.emergent) { mortalityRisk += 3; morbidityRisk += 15; }
    if (formData.functionalStatus === 'dependent') { mortalityRisk += 2; morbidityRisk += 10; }
    if (formData.chf) { mortalityRisk += 1.5; morbidityRisk += 8; }
    if (formData.copd) { mortalityRisk += 1; morbidityRisk += 7; }
    if (formData.dialysis) { mortalityRisk += 3; morbidityRisk += 15; }
    if (formData.diabetes) { mortalityRisk += 0.5; morbidityRisk += 3; }
    if (formData.sepsis) { mortalityRisk += 4; morbidityRisk += 20; }
    if (formData.ventilatorDependent) { mortalityRisk += 3; morbidityRisk += 15; }
    if (formData.ascites) { mortalityRisk += 2; morbidityRisk += 10; }
    if (formData.albumin && parseFloat(formData.albumin) < 3.0) { mortalityRisk += 1.5; morbidityRisk += 8; }
    if (formData.weightLoss) { mortalityRisk += 1; morbidityRisk += 5; }

    return {
      mortality: Math.min(mortalityRisk.toFixed(1), 50),
      morbidity: Math.min(morbidityRisk.toFixed(1), 80),
      pneumonia: (morbidityRisk * 0.2).toFixed(1),
      cardiac: (morbidityRisk * 0.15).toFixed(1),
      ssi: (morbidityRisk * 0.25).toFixed(1),
      vte: (morbidityRisk * 0.08).toFixed(1),
      los: formData.asaClass >= '3' ? '5-7 days' : '2-4 days'
    };
  };

  useEffect(() => {
    if (formData.age && formData.asaClass) {
      setNsqipResults(calculateNSQIPRisk());
    }
  }, [formData.age, formData.asaClass, formData.emergent, formData.functionalStatus,
      formData.chf, formData.copd, formData.dialysis, formData.diabetes, formData.sepsis,
      formData.ventilatorDependent, formData.ascites, formData.albumin, formData.weightLoss]);

  const getRiskLevel = () => {
    const stopBangScore = calculateStopBang();
    const hasCardiac = formData.cad || formData.chf;
    const hasResp = formData.copd || formData.osa;
    const poorFunc = formData.functionalCapacity === 'poor';

    if ((stopBangScore >= 5) || (hasCardiac && poorFunc) || formData.asaClass >= '4') {
      return { level: 'High', color: 'red' };
    } else if (stopBangScore >= 3 || hasCardiac || hasResp || formData.asaClass === '3') {
      return { level: 'Moderate', color: 'yellow' };
    } else {
      return { level: 'Low', color: 'green' };
    }
  };

  const exportToJSON = () => {
    const dataStr = JSON.stringify(formData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const filename = 'preop_' + (formData.mrn || 'patient') + '.json';
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportToHTML = () => {
    const risk = getRiskLevel();
    const nsqip = nsqipResults || calculateNSQIPRisk();

    const html = '<html><head><title>Preop Assessment</title></head><body><h1>Preoperative Assessment Report</h1><p>Patient: ' +
      formData.patientName + '</p><p>MRN: ' + formData.mrn + '</p><p>Risk Level: ' + risk.level +
      '</p><p>NSQIP Mortality: ' + nsqip.mortality + '%</p></body></html>';

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const filename = 'preop_' + (formData.mrn || 'patient') + '.html';
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const tabs = [
    { id: 'demographics', label: 'Demographics', icon: User },
    { id: 'surgical', label: 'Surgical', icon: Activity },
    { id: 'medical', label: 'Medical History', icon: Heart },
    { id: 'medications', label: 'Medications', icon: Pill },
    { id: 'nsqip', label: 'NSQIP Risk', icon: TrendingUp },
    { id: 'eras', label: 'ERAS Protocol', icon: ClipboardCheck },
    { id: 'summary', label: 'Summary', icon: FileText }
  ];

  const erasPreopItems = ['Patient education', 'Preoperative optimization', 'No prolonged fasting', 'Carbohydrate loading',
    'No premedication', 'Antibiotic prophylaxis', 'VTE prophylaxis', 'Skin preparation'];

  const erasIntraopItems = ['Multimodal analgesia', 'Avoid long-acting opioids', 'PONV prophylaxis',
    'Normothermia', 'Goal-directed fluid', 'Avoid drains', 'Minimally invasive'];

  const erasPostopItems = ['Early mobilization', 'Early oral intake', 'Remove catheters', 'Multimodal analgesia postop',
    'GI function', 'Avoid NGT', 'Audit outcomes', 'Discharge planning'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Perioperative Assessment Tool</h1>
              <p className="text-gray-600 mt-1">With NSQIP risk calculator and ERAS protocols</p>
            </div>
            <div className="flex gap-2">
              <button onClick={exportToJSON} className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
                <Download className="w-4 h-4" />JSON
              </button>
              <button onClick={exportToHTML} className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">
                <Download className="w-4 h-4" />Report
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg mb-6">
          <div className="flex overflow-x-auto border-b">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={'flex items-center gap-2 px-6 py-4 font-medium transition-colors whitespace-nowrap ' +
                    (activeTab === tab.id ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50' : 'text-gray-600 hover:bg-gray-50')}>
                  <Icon className="w-4 h-4" />{tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-6">
            {activeTab === 'demographics' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Patient Demographics</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Patient Name</label>
                    <input type="text" value={formData.patientName} onChange={(e) => handleInputChange('patientName', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">MRN</label>
                    <input type="text" value={formData.mrn} onChange={(e) => handleInputChange('mrn', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                    <input type="date" value={formData.dob} onChange={(e) => handleInputChange('dob', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
                    <input type="text" value={formData.age} readOnly className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sex</label>
                    <select value={formData.sex} onChange={(e) => handleInputChange('sex', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Select...</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Height (cm)</label>
                    <input type="number" value={formData.height} onChange={(e) => handleInputChange('height', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
                    <input type="number" value={formData.weight} onChange={(e) => handleInputChange('weight', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">BMI</label>
                    <input type="text" value={formData.bmi} readOnly className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 font-bold" />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'surgical' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Surgical Information</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Planned Procedure</label>
                    <input type="text" value={formData.procedure} onChange={(e) => handleInputChange('procedure', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Procedure Type</label>
                    <select value={formData.procedureType} onChange={(e) => handleInputChange('procedureType', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Select...</option>
                      <option value="General Surgery">General Surgery</option>
                      <option value="Orthopedic">Orthopedic</option>
                      <option value="Cardiac">Cardiac</option>
                      <option value="Vascular">Vascular</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ASA Physical Status</label>
                    <select value={formData.asaClass} onChange={(e) => handleInputChange('asaClass', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Select...</option>
                      <option value="1">I - Normal healthy patient</option>
                      <option value="2">II - Mild systemic disease</option>
                      <option value="3">III - Severe systemic disease</option>
                      <option value="4">IV - Severe disease</option>
                      <option value="5">V - Moribund</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Functional Status</label>
                    <select value={formData.functionalStatus} onChange={(e) => handleInputChange('functionalStatus', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Select...</option>
                      <option value="independent">Independent</option>
                      <option value="partially_dependent">Partially Dependent</option>
                      <option value="dependent">Totally Dependent</option>
                    </select>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg cursor-pointer">
                      <input type="checkbox" checked={formData.emergent} onChange={(e) => handleInputChange('emergent', e.target.checked)}
                        className="w-4 h-4 text-red-600 rounded" />
                      <span className="text-sm font-medium text-red-800">Emergency Surgery</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'medical' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Cardiovascular</h3>
                  <div className="grid md:grid-cols-2 gap-3">
                    {[
                      { field: 'hypertension', label: 'Hypertension' },
                      { field: 'cad', label: 'Coronary Artery Disease' },
                      { field: 'chf', label: 'Congestive Heart Failure' }
                    ].map(item => (
                      <label key={item.field} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                        <input type="checkbox" checked={formData[item.field]} onChange={(e) => handleInputChange(item.field, e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded" />
                        <span className="text-sm text-gray-700">{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Respiratory</h3>
                  <div className="grid md:grid-cols-2 gap-3">
                    {[
                      { field: 'asthma', label: 'Asthma' },
                      { field: 'copd', label: 'COPD' },
                      { field: 'osa', label: 'Obstructive Sleep Apnea' },
                      { field: 'ventilatorDependent', label: 'Ventilator Dependent' }
                    ].map(item => (
                      <label key={item.field} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                        <input type="checkbox" checked={formData[item.field]} onChange={(e) => handleInputChange(item.field, e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded" />
                        <span className="text-sm text-gray-700">{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Endocrine/Other</h3>
                  <div className="grid md:grid-cols-2 gap-3">
                    {[
                      { field: 'diabetes', label: 'Diabetes Mellitus' },
                      { field: 'renalDisease', label: 'Renal Disease' },
                      { field: 'dialysis', label: 'On Dialysis' },
                      { field: 'liverDisease', label: 'Liver Disease' },
                      { field: 'ascites', label: 'Ascites' },
                      { field: 'weightLoss', label: 'Weight Loss >10%' },
                      { field: 'sepsis', label: 'Sepsis/SIRS' }
                    ].map(item => (
                      <label key={item.field} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                        <input type="checkbox" checked={formData[item.field]} onChange={(e) => handleInputChange(item.field, e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded" />
                        <span className="text-sm text-gray-700">{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">STOP-BANG Score</h3>
                  <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                    <div className="grid md:grid-cols-2 gap-2">
                      {['Snoring', 'Tired/Fatigued', 'Observed apnea', 'Pressure (HTN)', 'BMI > 35', 'Age > 50', 'Neck > 40cm', 'Male gender'].map(item => (
                        <label key={item} className="flex items-center gap-2 p-2 hover:bg-purple-100 rounded cursor-pointer">
                          <input type="checkbox" checked={(formData.stopBang || []).includes(item)} onChange={() => toggleArrayField('stopBang', item)}
                            className="w-4 h-4 text-purple-600 rounded" />
                          <span className="text-sm text-gray-700">{item}</span>
                        </label>
                      ))}
                    </div>
                    <div className="mt-3 p-3 bg-purple-100 rounded-lg text-center">
                      <span className="font-bold text-purple-800">Score: {calculateStopBang()}/8</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'medications' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Medications & Labs</h2>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current Medications</label>
                  <textarea value={formData.medications} onChange={(e) => handleInputChange('medications', e.target.value)} rows="4"
                    placeholder="List all medications..." className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                </div>
                <div className="grid md:grid-cols-3 gap-4 mt-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hemoglobin (g/dL)</label>
                    <input type="number" step="0.1" value={formData.hemoglobin} onChange={(e) => handleInputChange('hemoglobin', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Creatinine (mg/dL)</label>
                    <input type="number" step="0.1" value={formData.creatinine} onChange={(e) => handleInputChange('creatinine', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Albumin (g/dL)</label>
                    <input type="number" step="0.1" value={formData.albumin} onChange={(e) => handleInputChange('albumin', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'nsqip' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-gray-900 mb-4">NSQIP Risk Calculator</h2>
                {nsqipResults ? (
                  <div className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="p-6 rounded-lg bg-red-50 border-l-4 border-red-500">
                        <h3 className="text-sm font-medium text-gray-700 mb-1">30-Day Mortality Risk</h3>
                        <p className="text-3xl font-bold text-gray-900">{nsqipResults.mortality}%</p>
                      </div>
                      <div className="p-6 rounded-lg bg-yellow-50 border-l-4 border-yellow-500">
                        <h3 className="text-sm font-medium text-gray-700 mb-1">Any Morbidity</h3>
                        <p className="text-3xl font-bold text-gray-900">{nsqipResults.morbidity}%</p>
                      </div>
                    </div>
                    <div className="bg-white rounded-lg border p-4">
                      <table className="w-full">
                        <tbody>
                          <tr className="border-b"><td className="py-2">Pneumonia</td><td className="py-2 font-bold text-right">{nsqipResults.pneumonia}%</td></tr>
                          <tr className="border-b"><td className="py-2">Cardiac Complication</td><td className="py-2 font-bold text-right">{nsqipResults.cardiac}%</td></tr>
                          <tr className="border-b"><td className="py-2">Surgical Site Infection</td><td className="py-2 font-bold text-right">{nsqipResults.ssi}%</td></tr>
                          <tr><td className="py-2">Expected Length of Stay</td><td className="py-2 font-bold text-right">{nsqipResults.los}</td></tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 p-8 rounded-lg text-center">
                    <p className="text-gray-600">Complete patient demographics and surgical info to calculate risk.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'eras' && (
              <div className="space-y-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">ERAS Protocol Checklist</h2>
                <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
                  <h3 className="text-lg font-semibold mb-4">Preoperative ({(formData.erasPreop || []).length}/{erasPreopItems.length})</h3>
                  <div className="space-y-2">
                    {erasPreopItems.map(item => (
                      <label key={item} className="flex items-center gap-3 p-3 bg-white rounded-lg cursor-pointer">
                        <input type="checkbox" checked={(formData.erasPreop || []).includes(item)} onChange={() => toggleArrayField('erasPreop', item)}
                          className="w-5 h-5 text-blue-600 rounded" />
                        <span className="text-sm text-gray-700">{item}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="bg-green-50 p-6 rounded-lg border border-green-200">
                  <h3 className="text-lg font-semibold mb-4">Intraoperative ({(formData.erasIntraop || []).length}/{erasIntraopItems.length})</h3>
                  <div className="space-y-2">
                    {erasIntraopItems.map(item => (
                      <label key={item} className="flex items-center gap-3 p-3 bg-white rounded-lg cursor-pointer">
                        <input type="checkbox" checked={(formData.erasIntraop || []).includes(item)} onChange={() => toggleArrayField('erasIntraop', item)}
                          className="w-5 h-5 text-green-600 rounded" />
                        <span className="text-sm text-gray-700">{item}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="bg-purple-50 p-6 rounded-lg border border-purple-200">
                  <h3 className="text-lg font-semibold mb-4">Postoperative ({(formData.erasPostop || []).length}/{erasPostopItems.length})</h3>
                  <div className="space-y-2">
                    {erasPostopItems.map(item => (
                      <label key={item} className="flex items-center gap-3 p-3 bg-white rounded-lg cursor-pointer">
                        <input type="checkbox" checked={(formData.erasPostop || []).includes(item)} onChange={() => toggleArrayField('erasPostop', item)}
                          className="w-5 h-5 text-purple-600 rounded" />
                        <span className="text-sm text-gray-700">{item}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg border">
                  <h3 className="text-lg font-semibold mb-3">Overall Compliance</h3>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-3xl font-bold text-gray-900">
                      {Math.round((((formData.erasPreop || []).length + (formData.erasIntraop || []).length + (formData.erasPostop || []).length) /
                      (erasPreopItems.length + erasIntraopItems.length + erasPostopItems.length)) * 100)}%
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'summary' && (
              <div className="space-y-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Assessment Summary</h2>

                {(() => {
                  const risk = getRiskLevel();
                  return (
                    <div className={'p-6 rounded-lg border-l-4 ' +
                      (risk.color === 'red' ? 'bg-red-50 border-red-500' :
                       risk.color === 'yellow' ? 'bg-yellow-50 border-yellow-500' : 'bg-green-50 border-green-500')}>
                      <div className="flex items-center gap-3 mb-3">
                        {risk.color === 'red' ? <AlertCircle className="w-6 h-6 text-red-600" /> :
                         risk.color === 'yellow' ? <AlertCircle className="w-6 h-6 text-yellow-600" /> :
                         <CheckCircle className="w-6 h-6 text-green-600" />}
                        <h3 className={'text-xl font-bold ' +
                          (risk.color === 'red' ? 'text-red-900' :
                           risk.color === 'yellow' ? 'text-yellow-900' : 'text-green-900')}>
                          Overall Risk: {risk.level}
                        </h3>
                      </div>
                      <div className="grid md:grid-cols-2 gap-3 text-sm">
                        <div><span className="font-semibold">ASA Class:</span> {formData.asaClass || 'Not specified'}</div>
                        <div><span className="font-semibold">STOP-BANG:</span> {calculateStopBang()}/8</div>
                      </div>
                    </div>
                  );
                })()}

                {nsqipResults && (
                  <div className="bg-white p-6 rounded-lg border">
                    <h3 className="text-lg font-semibold mb-3">NSQIP Risk Summary</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                      <div className="text-center p-4 bg-red-50 rounded-lg">
                        <p className="text-sm text-gray-600 mb-1">30-Day Mortality</p>
                        <p className="text-2xl font-bold text-red-600">{nsqipResults.mortality}%</p>
                      </div>
                      <div className="text-center p-4 bg-yellow-50 rounded-lg">
                        <p className="text-sm text-gray-600 mb-1">Any Morbidity</p>
                        <p className="text-2xl font-bold text-yellow-600">{nsqipResults.morbidity}%</p>
                      </div>
                      <div className="text-center p-4 bg-blue-50 rounded-lg">
                        <p className="text-sm text-gray-600 mb-1">Expected LOS</p>
                        <p className="text-2xl font-bold text-blue-600">{nsqipResults.los}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-white p-6 rounded-lg border">
                  <h3 className="text-lg font-semibold mb-3">Patient Information</h3>
                  <div className="grid md:grid-cols-2 gap-3 text-sm">
                    <div><span className="font-semibold">Name:</span> {formData.patientName || 'Not entered'}</div>
                    <div><span className="font-semibold">MRN:</span> {formData.mrn || 'Not entered'}</div>
                    <div><span className="font-semibold">Age:</span> {formData.age || 'Not calculated'} years</div>
                    <div><span className="font-semibold">BMI:</span> {formData.bmi || 'Not calculated'}</div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg border">
                  <h3 className="text-lg font-semibold mb-3">ERAS Protocol Compliance</h3>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Preop</p>
                      <p className="text-xl font-bold text-blue-600">{(formData.erasPreop || []).length}/{erasPreopItems.length}</p>
                    </div>
                    <div className="text-center p-3 bg-green-50 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Intraop</p>
                      <p className="text-xl font-bold text-green-600">{(formData.erasIntraop || []).length}/{erasIntraopItems.length}</p>
                    </div>
                    <div className="text-center p-3 bg-purple-50 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Postop</p>
                      <p className="text-xl font-bold text-purple-600">{(formData.erasPostop || []).length}/{erasPostopItems.length}</p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 justify-center pt-6">
                  <button onClick={exportToJSON} className="flex items-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 shadow-lg">
                    <Download className="w-5 h-5" />Export Data (JSON)
                  </button>
                  <button onClick={exportToHTML} className="flex items-center gap-2 px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 shadow-lg">
                    <Download className="w-5 h-5" />Generate Report (HTML)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PreoperativeAssessment;
