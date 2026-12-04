import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

type Props = {
  assignmentBreakdown: {
    label: string;
    count: number;
    color: string;
  }[];
  studentPerformance: {
    student: {
      name: string;
    };
    progress: {
      percentage: number;
    };
  }[];
};

export default function DashboardAnalytics({
  assignmentBreakdown,
  studentPerformance,
}: Props) {
  const total = assignmentBreakdown.reduce(
    (sum, item) => sum + item.count,
    0
  );

  const performanceData = studentPerformance.map(
    ({ student, progress }) => ({
      name: student.name,
      completion: progress.percentage,
    })
  );

  return (
    <section className="dashboard-analytics">
      <div className="panel analytics-card">
        <h2>Assignment Distribution</h2>
        <p>Assignment status across the selected records.</p>

        {total === 0 ? (
          <p className="analytics-empty">
            No assignments available.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={assignmentBreakdown}
                dataKey="count"
                nameKey="label"
                innerRadius={65}
                outerRadius={100}
                paddingAngle={3}
              >
                {assignmentBreakdown.map((item) => (
                  <Cell
                    key={item.label}
                    fill={item.color}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="panel analytics-card">
        <h2>Student Completion Rates</h2>
        <p>Compare individual student performance.</p>

        {performanceData.length === 0 ? (
          <p className="analytics-empty">
            No students available.
          </p>
        ) : (
          <ResponsiveContainer
            width="100%"
            height={Math.max(300, performanceData.length * 45)}
          >
            <BarChart
              data={performanceData}
              layout="vertical"
              margin={{ top: 15, right: 25, bottom: 10, left: 10 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
              />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={115}
                tick={{ fontSize: 12 }}
              />
              <Tooltip
                formatter={(value) => `${value}%`}
              />
              <Bar
                dataKey="completion"
                name="Completion"
                fill="#21804a"
                radius={[0, 6, 6, 0]}
                barSize={22}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
