import { useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

function App() {
  const [dataPoints, setDataPoints] = useState([]);

  useEffect(() => {
    const socket = new WebSocket("ws://localhost:8080");

    socket.onmessage = (event) => {
      const parsed = JSON.parse(event.data);
      // Keep only last 150 points
      setDataPoints((prev) => [...prev.slice(-149), parsed]);
    };

    socket.onerror = (err) => {
      console.error("WebSocket error:", err);
    };

    return () => socket.close();
  }, []);

  const chartData = {
    labels: dataPoints.map((p) => p.millis),
    datasets: [
      {
        label: "X Accel (g)",
        data: dataPoints.map((p) => p.x),
        fill: false,
        borderColor: "yellow",
        tension: 0.1,
      },
    ],
  };

  return (
    <div style={{ padding: 20 }}>
      <h1>Ashburn Live Dashboard</h1>

      {dataPoints.length > 0 ? (
        <>
          <p>Steps: {dataPoints[dataPoints.length - 1].steps}</p>
          <p>X Accel: {dataPoints[dataPoints.length - 1].x.toFixed(2)}</p>
          <p>Millis: {dataPoints[dataPoints.length - 1].millis}</p>
          <p>Mode: {dataPoints[dataPoints.length - 1].mode}</p>

          <div style={{ height: 300 }}>
            <Line data={chartData} />
          </div>
        </>
      ) : (
        <p>Waiting for data...</p>
      )}
    </div>
  );
}

export default App;
