import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
       <div className="flex items-center justify-center h-screen bg-gray-100">
      <div className="p-10 bg-white rounded-xl shadow-xl text-center">
        
        <h1 className="text-3xl font-bold mb-6">Welcome</h1>
        <p className="mb-6 text-gray-700">Login to continue</p>

        <a
          href="http://localhost:5000/auth/google"
          className="px-6 py-3 flex items-center justify-center gap-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
        >
          <img
            src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/google/google-original.svg"
            className="w-6 h-6"
          />
          Login with Google
        </a>
      </div>
    </div>
    </>
  )
}

export default App
