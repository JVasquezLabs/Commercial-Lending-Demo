
import React, { useState, useEffect } from 'react';
import { CheckCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const StatusItem = ({ text, status, delay }) => {
  const variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { delay, duration: 0.5 } }
  };

  return (
    <motion.div
      variants={variants}
      initial="hidden"
      animate="visible"
      className={`flex items-center justify-between p-4 rounded-lg border transition-all duration-300 ${
      status === 'completed' ?
      'bg-green-50 border-green-200' :
      status === 'in_progress' ?
      'bg-blue-50 border-blue-300 ring-2 ring-blue-200' :
      'bg-slate-50 border-slate-200 opacity-60'}`
      }>

      <span
        className={`font-medium ${
        status === 'completed' ?
        'text-green-800' :
        status === 'in_progress' ?
        'text-blue-800' :
        'text-slate-500'}`
        }>

        {text}
      </span>
      {status === 'completed' && <CheckCircle className="w-5 h-5 text-green-600" />}
      {status === 'in_progress' && <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />}
    </motion.div>);

};

export default function AnalyzingOptionsStep() {
  const [statuses, setStatuses] = useState([
  { text: 'Analyzing your business profile...', status: 'pending' },
  { text: 'Contacting our network of lenders...', status: 'pending' },
  { text: 'Evaluating 1,000 programs...', status: 'pending' },
  { text: 'Identifying your best funding options...', status: 'pending' },
  { text: 'Pre-approval analysis complete!', status: 'pending' }]
  );

  useEffect(() => {
    const timers = [
    setTimeout(() => setStatuses((s) => s.map((item, i) => i === 0 ? { ...item, status: 'in_progress' } : item)), 500),
    setTimeout(() => setStatuses((s) => s.map((item, i) => i === 0 ? { ...item, status: 'completed' } : i === 1 ? { ...item, status: 'in_progress' } : item)), 1500),
    setTimeout(() => setStatuses((s) => s.map((item, i) => i <= 0 ? { ...item, status: 'completed' } : i === 1 ? { ...item, status: 'completed' } : i === 2 ? { ...item, status: 'in_progress' } : item)), 2800),
    setTimeout(() => setStatuses((s) => s.map((item, i) => i <= 1 ? { ...item, status: 'completed' } : i === 2 ? { ...item, status: 'completed' } : i === 3 ? { ...item, status: 'in_progress' } : item)), 4200),
    setTimeout(() => setStatuses((s) => s.map((item, i) => i <= 2 ? { ...item, status: 'completed' } : i === 3 ? { ...item, status: 'completed' } : i === 4 ? { ...item, status: 'in_progress' } : item)), 5500),
    setTimeout(() => setStatuses((s) => s.map((item, i) => i <= 3 ? { ...item, status: 'completed' } : i === 4 ? { ...item, status: 'completed' } : item)), 6000)];


    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="text-center py-12">
      <Loader2 className="w-12 h-12 mx-auto animate-spin text-blue-600" />
      <h2 className="mt-6 text-2xl font-bold text-[#1B2E51]">Analyzing Your Options</h2>
      <p className="mt-2 text-slate-600 max-w-md mx-auto">
        We're working with our network of lenders to find your best funding options.
      </p>
      <p className="mt-4 font-semibold text-slate-700">We partner with 100+ lenders to find your best match.

      </p>

      <div className="mt-8 max-w-lg mx-auto space-y-3">
        {statuses.map((item, index) =>
        <StatusItem key={index} text={item.text} status={item.status} delay={index * 0.15} />
        )}
      </div>

       <div className="mt-8 flex items-center justify-center gap-2 text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>This may take a few moments...</span>
      </div>
    </div>);

}
