"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type ChartItem = {
  name: string;
  value: number;
};

type AnalysisChartsProps = {
  currency: string;
  commission: number;
  billed: number;
  tutorEarnings: number;
  approvedHours: number;
  approvedSessions: number;
  averageCommission: number;
  commissionRate: number;
  averageRating: number;
  platformData: ChartItem[];
  applicationData: ChartItem[];
  contractData: ChartItem[];
  topTutors: ChartItem[];
  monthlyCommission: ChartItem[];
};

const colors = [
  "#0f766e",
  "#2563eb",
  "#f59e0b",
  "#dc2626",
  "#7c3aed",
];

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card min-w-0">
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>

      <div className="mt-5 h-72 w-full">
        {children}
      </div>
    </section>
  );
}

function moneyTooltip(
  value:
    | number
    | string
    | readonly (number | string)[]
    | undefined,
  currency: string
) {
  const amount = Array.isArray(value)
    ? value[0]
    : value;

  return [
    `${currency} ${Number(amount ?? 0).toFixed(2)}`,
    "Amount",
  ];
}

export default function AnalysisCharts({
  currency,
  commission,
  billed,
  tutorEarnings,
  approvedHours,
  approvedSessions,
  averageCommission,
  commissionRate,
  averageRating,
  platformData,
  applicationData,
  contractData,
  topTutors,
  monthlyCommission,
}: AnalysisChartsProps) {
  const financialData = [
    { name: "Billed", value: billed },
    { name: "Commission", value: commission },
    { name: "Tutor earnings", value: tutorEarnings },
  ];

  const activityData = [
    { name: "Approved hours", value: approvedHours },
    { name: "Approved sessions", value: approvedSessions },
    { name: "Average commission", value: averageCommission },
  ];

  const qualityData = [
    { name: "Average rating", value: averageRating },
    { name: "Commission rate", value: commissionRate },
  ];

  return (
    <div className="mt-7 grid gap-6 lg:grid-cols-2">
      <ChartCard
        title="Financial overview"
        subtitle="Billed amount, commission, and tutor earnings"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={financialData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#dbe5ed" />
            <XAxis dataKey="name" tick={{ fill: "#64748b" }} />
            <YAxis tick={{ fill: "#64748b" }} />
            <Tooltip
              formatter={(value) => moneyTooltip(value, currency)}
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #dbe5ed",
              }}
            />
            <Bar dataKey="value" radius={[8, 8, 0, 0]}>
              {financialData.map((item, index) => (
                <Cell key={item.name} fill={colors[index]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Commission trend"
        subtitle="Monthly commission earned"
      >
        {monthlyCommission.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyCommission}>
              <defs>
                <linearGradient id="commissionFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f766e" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#dbe5ed" />
              <XAxis dataKey="name" tick={{ fill: "#64748b" }} />
              <YAxis tick={{ fill: "#64748b" }} />
              <Tooltip
                formatter={(value) => moneyTooltip(value, currency)}
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #dbe5ed",
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#0f766e"
                strokeWidth={3}
                fill="url(#commissionFill)"
                activeDot={{ r: 7 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            No commission records in this period.
          </div>
        )}
      </ChartCard>

      <ChartCard
        title="Top tutors by commission"
        subtitle="Highest commission-producing tutors"
      >
        {topTutors.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topTutors} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#dbe5ed" />
              <XAxis type="number" tick={{ fill: "#64748b" }} />
              <YAxis
                type="category"
                dataKey="name"
                width={110}
                tick={{ fill: "#64748b", fontSize: 12 }}
              />
              <Tooltip
                formatter={(value) => moneyTooltip(value, currency)}
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #dbe5ed",
                }}
              />
              <Bar dataKey="value" fill="#2563eb" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            No tutor commission records.
          </div>
        )}
      </ChartCard>

      <ChartCard
        title="Contract status"
        subtitle="Active, cancelled, and completed contracts"
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={contractData}
              dataKey="value"
              nameKey="name"
              innerRadius={65}
              outerRadius={105}
              paddingAngle={4}
            >
              {contractData.map((item, index) => (
                <Cell key={item.name} fill={colors[index]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #dbe5ed",
              }}
            />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Tutor applications"
        subtitle="Pending, approved, and rejected tutors"
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={applicationData}
              dataKey="value"
              nameKey="name"
              innerRadius={65}
              outerRadius={105}
              paddingAngle={4}
            >
              {applicationData.map((item, index) => (
                <Cell key={item.name} fill={colors[index]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #dbe5ed",
              }}
            />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Platform totals"
        subtitle="Parents, tutors, and active contracts"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={platformData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#dbe5ed" />
            <XAxis dataKey="name" tick={{ fill: "#64748b" }} />
            <YAxis allowDecimals={false} tick={{ fill: "#64748b" }} />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #dbe5ed",
              }}
            />
            <Bar dataKey="value" fill="#0f766e" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Activity overview"
        subtitle="Approved hours, sessions, and average commission"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={activityData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#dbe5ed" />
            <XAxis dataKey="name" tick={{ fill: "#64748b" }} />
            <YAxis tick={{ fill: "#64748b" }} />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #dbe5ed",
              }}
            />
            <Bar dataKey="value" fill="#7c3aed" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Quality & commission"
        subtitle="Average tutor rating and commission percentage"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={qualityData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#dbe5ed" />
            <XAxis dataKey="name" tick={{ fill: "#64748b" }} />
            <YAxis tick={{ fill: "#64748b" }} />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #dbe5ed",
              }}
            />
            <Bar dataKey="value" fill="#f59e0b" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
