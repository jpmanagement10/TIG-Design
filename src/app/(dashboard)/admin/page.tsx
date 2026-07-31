"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  ShieldCheck, 
  Users, 
  Sparkles, 
  Layers, 
  AlertCircle, 
  Loader, 
  Edit2, 
  Briefcase, 
  DollarSign,
  Settings,
  Activity,
  CheckCircle,
  XCircle,
  Database
} from "lucide-react";

import { useGetUsers } from "@/features/auth/api/use-get-users";
import { useUpdateUser } from "@/features/auth/api/use-update-user";
import { useGetOrders } from "@/features/orders/api/use-get-orders";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export default function AdminControlCenterPage() {
  const { data: usersData, isLoading: isUsersLoading, isError: isUsersError } = useGetUsers();
  const { data: ordersData, isLoading: isOrdersLoading } = useGetOrders();
  const updateUserMutation = useUpdateUser();

  const [activeTab, setActiveTab] = useState<"users" | "ai-config" | "analytics">("users");

  // Admin Config State
  const [configs, setConfigs] = useState<any>({ flags: [], providers: [], models: [], routes: [] });
  const [isConfigLoading, setIsConfigLoading] = useState(false);

  // Analytics State
  const [analytics, setAnalytics] = useState<any>(null);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [newCredits, setNewCredits] = useState<number>(0);
  const [editingRouteId, setEditingRouteId] = useState<string | null>(null);
  const [tempRouteConfig, setTempRouteConfig] = useState<any>({});

  // Fetch configs & analytics
  useEffect(() => {
    fetchConfigs();
    fetchAnalytics();
  }, []);

  const fetchConfigs = async () => {
    setIsConfigLoading(true);
    try {
      const res = await fetch("/api/admin-settings/configs");
      const json = await res.json();
      if (json.data) {
        setConfigs(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsConfigLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    setIsAnalyticsLoading(true);
    try {
      const res = await fetch("/api/admin-settings/analytics");
      const json = await res.json();
      if (json.data) {
        setAnalytics(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyticsLoading(false);
    }
  };

  const toggleFeatureFlag = async (flagKey: string, currentEnabled: boolean) => {
    try {
      const res = await fetch("/api/admin-settings/feature-flags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flagKey, isEnabled: !currentEnabled })
      });
      if (res.ok) {
        fetchConfigs();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const saveRouteConfig = async (routeId: string) => {
    try {
      const res = await fetch("/api/admin-settings/model-routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routeId,
          primaryModelId: tempRouteConfig.primaryModelId,
          fallbackModelId: tempRouteConfig.fallbackModelId || null,
          temperature: Number(tempRouteConfig.temperature)
        })
      });
      if (res.ok) {
        setEditingRouteId(null);
        fetchConfigs();
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (isUsersLoading || isOrdersLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader className="size-8 animate-spin text-purple-600" />
        <p className="text-sm text-muted-foreground font-medium">Loading Admin Control Center & Platform Governance...</p>
      </div>
    );
  }

  if (isUsersError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4 text-center p-6">
        <AlertCircle className="size-10 text-red-500" />
        <h3 className="text-lg font-bold text-slate-900">Access Restricted / Error</h3>
        <p className="text-xs text-muted-foreground max-w-sm">
          You must be an authenticated platform Administrator (`role === &apos;ADMIN&apos;`) to view this command center.
        </p>
        <Link href="/">
          <Button size="sm" variant="outline">Return to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const userList = usersData || [];
  const orderList = ordersData || [];

  const totalCreditsCharged = orderList.reduce((acc: number, o: any) => acc + (o.creditsCharged || 0), 0);
  const designersCount = userList.filter((u: any) => u.role === "DESIGNER").length;
  const adminsCount = userList.filter((u: any) => u.role === "ADMIN").length;

  const onRoleChange = (userId: string, newRole: "CUSTOMER" | "DESIGNER" | "ADMIN") => {
    updateUserMutation.mutate({ id: userId, json: { role: newRole } });
  };

  const onCreditsSave = (userId: string) => {
    updateUserMutation.mutate(
      { id: userId, json: { creditBalance: newCredits } },
      { onSuccess: () => setEditingUserId(null) }
    );
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
        <div>
          <div className="flex items-center gap-x-2 text-purple-600 font-bold text-xs uppercase tracking-wider mb-1">
            <ShieldCheck className="size-4" />
            <span>Platform Governance & Administration</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Control Center
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage user roles, adjust credit ledger balances, configure AI models and feature flags, and monitor platform telemetry.
          </p>
        </div>

        <div className="flex items-center gap-x-3">
          <Link href="/designer">
            <Button variant="outline" size="sm" className="text-xs font-semibold gap-x-1.5">
              <Briefcase className="size-3.5" />
              Designer Portal
            </Button>
          </Link>
          <Link href="/orders">
            <Button variant="outline" size="sm" className="text-xs font-semibold gap-x-1.5">
              All Orders Queue ({orderList.length})
            </Button>
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b space-x-6 text-sm font-medium">
        <button 
          onClick={() => setActiveTab("users")}
          className={`pb-3 border-b-2 transition-all flex items-center gap-x-2 ${activeTab === "users" ? "border-purple-600 text-purple-600" : "border-transparent text-muted-foreground hover:text-slate-800"}`}
        >
          <Users className="size-4" />
          User Governance
        </button>
        <button 
          onClick={() => setActiveTab("ai-config")}
          className={`pb-3 border-b-2 transition-all flex items-center gap-x-2 ${activeTab === "ai-config" ? "border-purple-600 text-purple-600" : "border-transparent text-muted-foreground hover:text-slate-800"}`}
        >
          <Settings className="size-4" />
          AI Gateway & Routing Config
        </button>
        <button 
          onClick={() => setActiveTab("analytics")}
          className={`pb-3 border-b-2 transition-all flex items-center gap-x-2 ${activeTab === "analytics" ? "border-purple-600 text-purple-600" : "border-transparent text-muted-foreground hover:text-slate-800"}`}
        >
          <Activity className="size-4" />
          AI Analytics & Telemetry
        </button>
      </div>

      {/* Tab: Users */}
      {activeTab === "users" && (
        <div className="space-y-6">
          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card border rounded-xl p-5 shadow-sm space-y-1">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-x-1.5">
                <Users className="size-4 text-purple-600" />
                Total Registered Users
              </span>
              <p className="text-2xl font-bold text-slate-900">{userList.length}</p>
              <p className="text-[11px] text-muted-foreground">
                {designersCount} Designers · {adminsCount} Admins
              </p>
            </div>

            <div className="bg-card border rounded-xl p-5 shadow-sm space-y-1">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-x-1.5">
                <Briefcase className="size-4 text-blue-600" />
                Total Design Orders
              </span>
              <p className="text-2xl font-bold text-slate-900">{orderList.length}</p>
              <p className="text-[11px] text-muted-foreground">
                Professional human refinement checkout
              </p>
            </div>

            <div className="bg-card border rounded-xl p-5 shadow-sm space-y-1">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-x-1.5">
                <DollarSign className="size-4 text-emerald-600" />
                Order Credits Transacted
              </span>
              <p className="text-2xl font-bold text-slate-900">{totalCreditsCharged}</p>
              <p className="text-[11px] text-emerald-700 font-medium">
                Active credit economy
              </p>
            </div>

            <div className="bg-card border rounded-xl p-5 shadow-sm space-y-1">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-x-1.5">
                <Sparkles className="size-4 text-indigo-600" />
                AI Requirement Categories
              </span>
              <p className="text-2xl font-bold text-slate-900">35+</p>
              <p className="text-[11px] text-muted-foreground">
                Structured prompt templates seeded
              </p>
            </div>
          </div>

          {/* User Governance Table */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-x-2">
              <Users className="size-5 text-purple-600" />
              User Roles & Credit Ledger Management ({userList.length})
            </h2>

            <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b text-slate-600 font-semibold">
                      <th className="p-4">User Details</th>
                      <th className="p-4">Role Permission</th>
                      <th className="p-4">Credit Balance</th>
                      <th className="p-4 text-right">Governance Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {userList.map((user: any) => (
                      <tr key={user.id} className="hover:bg-slate-50/50 transition">
                        <td className="p-4">
                          <div className="font-bold text-slate-900">{user.name || "Unnamed User"}</div>
                          <div className="text-muted-foreground font-mono">{user.email}</div>
                        </td>
                        <td className="p-4">
                          <select
                            value={user.role || "CUSTOMER"}
                            onChange={(e) => onRoleChange(user.id, e.target.value as any)}
                            disabled={updateUserMutation.isPending}
                            className="bg-white border rounded px-2 py-1 font-semibold text-xs text-slate-800 shadow-2xs focus:outline-blue-600"
                          >
                            <option value="CUSTOMER">CUSTOMER</option>
                            <option value="DESIGNER">DESIGNER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>
                        <td className="p-4">
                          {editingUserId === user.id ? (
                            <div className="flex items-center gap-x-1.5">
                              <Input
                                type="number"
                                value={newCredits}
                                onChange={(e) => setNewCredits(Number(e.target.value))}
                                className="w-20 h-7 text-xs font-bold"
                              />
                              <Button
                                size="sm"
                                onClick={() => onCreditsSave(user.id)}
                                disabled={updateUserMutation.isPending}
                                className="h-7 px-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[10px]"
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditingUserId(null)}
                                className="h-7 px-2 text-[10px]"
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-x-2">
                              <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border">
                                {user.creditBalance ?? 0} Credits
                              </span>
                              <button
                                onClick={() => { setEditingUserId(user.id); setNewCredits(user.creditBalance ?? 0); }}
                                className="text-slate-400 hover:text-slate-700 p-1 rounded"
                                title="Adjust Credits"
                              >
                                <Edit2 className="size-3" />
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-x-2">
                            {user.role === "DESIGNER" && (
                              <Badge className="bg-blue-100 text-blue-800 text-[10px] font-semibold">
                                Portal Access Granted
                              </Badge>
                            )}
                            {user.role === "ADMIN" && (
                              <Badge className="bg-purple-100 text-purple-800 text-[10px] font-semibold">
                                Superadmin
                              </Badge>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: AI Config */}
      {activeTab === "ai-config" && (
        <div className="space-y-8">
          {/* Feature Flags */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-x-2">
              <Sparkles className="size-5 text-indigo-600" />
              Dynamic System Feature Flags
            </h2>
            <p className="text-xs text-muted-foreground">
              Toggle core design engine features and bypass billing rules instantly without redeploying.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {configs.flags.map((flag: any) => (
                <div key={flag.id} className="border rounded-xl p-5 bg-card flex flex-col justify-between space-y-4 shadow-2xs">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-sm font-mono">{flag.flagKey}</span>
                      <Badge className={flag.isEnabledByDefault ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-800"}>
                        {flag.isEnabledByDefault ? "Active" : "Disabled"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{flag.description}</p>
                  </div>
                  <Button 
                    size="sm" 
                    variant={flag.isEnabledByDefault ? "outline" : "default"}
                    onClick={() => toggleFeatureFlag(flag.flagKey, flag.isEnabledByDefault)}
                    className="w-full text-xs font-semibold"
                  >
                    {flag.isEnabledByDefault ? "Deactivate Flag" : "Activate Flag"}
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Model Routing Tables */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-x-2">
              <Database className="size-5 text-blue-600" />
              AI Intelligent Routing Rules & Gateways
            </h2>
            <p className="text-xs text-muted-foreground">
              Configure which large language model handles which specialized design task, along with thermal temperatures and failover fallbacks.
            </p>

            <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b text-slate-600 font-semibold">
                    <th className="p-4">AI Task Code</th>
                    <th className="p-4">Primary Model</th>
                    <th className="p-4">Fallback Model</th>
                    <th className="p-4">Temperature</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {configs.routes.map((route: any) => {
                    const isEditing = editingRouteId === route.id;
                    return (
                      <tr key={route.id} className="hover:bg-slate-50/50 transition">
                        <td className="p-4">
                          <span className="font-bold text-slate-900 font-mono bg-slate-100 px-2 py-1 rounded">
                            {route.taskCode}
                          </span>
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <select 
                              value={tempRouteConfig.primaryModelId}
                              onChange={(e) => setTempRouteConfig({ ...tempRouteConfig, primaryModelId: e.target.value })}
                              className="border rounded p-1"
                            >
                              {configs.models.map((m: any) => (
                                <option key={m.id} value={m.id}>{m.displayName} ({m.modelIdentifier})</option>
                              ))}
                            </select>
                          ) : (
                            <span className="font-semibold text-slate-800">
                              {configs.models.find((m: any) => m.id === route.primaryModelId)?.displayName || route.primaryModelId}
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <select 
                              value={tempRouteConfig.fallbackModelId || ""}
                              onChange={(e) => setTempRouteConfig({ ...tempRouteConfig, fallbackModelId: e.target.value })}
                              className="border rounded p-1"
                            >
                              <option value="">None (Fail immediately)</option>
                              {configs.models.map((m: any) => (
                                <option key={m.id} value={m.id}>{m.displayName}</option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-muted-foreground">
                              {configs.models.find((m: any) => m.id === route.fallbackModelId)?.displayName || "None"}
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <input 
                              type="number" 
                              step="0.1" 
                              min="0" 
                              max="2"
                              value={tempRouteConfig.temperature}
                              onChange={(e) => setTempRouteConfig({ ...tempRouteConfig, temperature: Number(e.target.value) })}
                              className="w-16 border rounded p-1 text-center"
                            />
                          ) : (
                            <span className="font-mono text-slate-700">{route.temperature}</span>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          {isEditing ? (
                            <div className="flex gap-x-2 justify-end">
                              <Button size="sm" className="bg-purple-600 text-white text-[10px] px-2.5 h-7" onClick={() => saveRouteConfig(route.id)}>
                                Save
                              </Button>
                              <Button size="sm" variant="outline" className="text-[10px] px-2.5 h-7" onClick={() => setEditingRouteId(null)}>
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-7 text-[10px] gap-x-1" 
                              onClick={() => {
                                setEditingRouteId(route.id);
                                setTempRouteConfig(route);
                              }}
                            >
                              <Edit2 className="size-3" />
                              Configure
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Analytics */}
      {activeTab === "analytics" && (
        <div className="space-y-8">
          {analytics ? (
            <>
              {/* Quality & Telemetry Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="border rounded-xl p-5 bg-card space-y-1 shadow-2xs">
                  <span className="text-xs font-semibold text-muted-foreground flex items-center gap-x-1.5">
                    <Activity className="size-4 text-purple-600" />
                    Average Latency
                  </span>
                  <p className="text-2xl font-bold text-slate-900">
                    {(analytics.qualityMetrics.avgLatency / 1000).toFixed(2)}s
                  </p>
                  <p className="text-[10px] text-muted-foreground">Multi-Agent complete build time</p>
                </div>

                <div className="border rounded-xl p-5 bg-card space-y-1 shadow-2xs">
                  <span className="text-xs font-semibold text-muted-foreground flex items-center gap-x-1.5">
                    <Sparkles className="size-4 text-indigo-600" />
                    Layout Quality Score
                  </span>
                  <p className="text-2xl font-bold text-slate-900">
                    {analytics.qualityMetrics.avgQuality.toFixed(1)} / 100
                  </p>
                  <p className="text-[10px] text-muted-foreground">WCAG 2.2 contrast compliance</p>
                </div>

                <div className="border rounded-xl p-5 bg-card space-y-1 shadow-2xs">
                  <span className="text-xs font-semibold text-muted-foreground flex items-center gap-x-1.5">
                    <CheckCircle className="size-4 text-emerald-600" />
                    Generation Success Rate
                  </span>
                  <p className="text-2xl font-bold text-slate-900">
                    {(analytics.qualityMetrics.successRate * 100).toFixed(1)}%
                  </p>
                  <p className="text-[10px] text-muted-foreground">Self-Correction recovery checks</p>
                </div>

                <div className="border rounded-xl p-5 bg-card space-y-1 shadow-2xs">
                  <span className="text-xs font-semibold text-muted-foreground flex items-center gap-x-1.5">
                    <Database className="size-4 text-blue-600" />
                    Total AI Builds
                  </span>
                  <p className="text-2xl font-bold text-slate-900">
                    {analytics.qualityMetrics.totalRuns} runs
                  </p>
                  <p className="text-[10px] text-muted-foreground">Synthesized responsive wireframes</p>
                </div>
              </div>

              {/* Model Costs ledger */}
              <div className="space-y-4">
                <h3 className="text-md font-bold text-slate-900">Model Usage Costs & Cache Savings</h3>
                <div className="bg-card border rounded-xl overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b text-slate-600 font-semibold">
                        <th className="p-4">Provider / Model</th>
                        <th className="p-4">Total Request Counts</th>
                        <th className="p-4">Tokens Consumed</th>
                        <th className="p-4">Cached Hits</th>
                        <th className="p-4">USD Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {analytics.costMetrics.map((c: any, index: number) => (
                        <tr key={index} className="hover:bg-slate-50/50 transition">
                          <td className="p-4 font-bold text-slate-800">
                            {c.providerSlug.toUpperCase()} — {c.modelIdentifier}
                          </td>
                          <td className="p-4 font-semibold text-slate-700">{c.totalRequests}</td>
                          <td className="p-4 font-mono">{c.totalTokens.toLocaleString()}</td>
                          <td className="p-4 text-emerald-700 font-bold">{c.cacheHits || 0}</td>
                          <td className="p-4 font-bold text-slate-900">${c.totalCostUsd.toFixed(4)}</td>
                        </tr>
                      ))}
                      {analytics.costMetrics.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-muted-foreground">
                            No billing usage records tracked yet in the ledger.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Provider Health Logs */}
              <div className="space-y-4">
                <h3 className="text-md font-bold text-slate-900">Provider Live Health Logs</h3>
                <div className="bg-card border rounded-xl overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b text-slate-600 font-semibold">
                        <th className="p-4">Provider</th>
                        <th className="p-4">Available Status</th>
                        <th className="p-4">Failure Rate</th>
                        <th className="p-4">Latency</th>
                        <th className="p-4">Last Check</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {analytics.healthLogs.map((h: any) => (
                        <tr key={h.id} className="hover:bg-slate-50/50 transition">
                          <td className="p-4 font-bold text-slate-800">{h.providerSlug.toUpperCase()}</td>
                          <td className="p-4">
                            <span className={`inline-flex items-center gap-1 font-semibold ${h.isAvailable ? "text-emerald-700" : "text-red-700"}`}>
                              {h.isAvailable ? <CheckCircle className="size-3.5" /> : <XCircle className="size-3.5" />}
                              {h.isAvailable ? "Online" : "Offline"}
                            </span>
                          </td>
                          <td className="p-4">{(h.failureRate * 100).toFixed(1)}%</td>
                          <td className="p-4 font-mono">{h.averageLatencyMs}ms</td>
                          <td className="p-4 text-muted-foreground">{new Date(h.updatedAt).toLocaleString()}</td>
                        </tr>
                      ))}
                      {analytics.healthLogs.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-muted-foreground">
                            No provider health metrics logs registered.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center p-8 border border-dashed rounded-xl">
              <Loader className="size-8 animate-spin mx-auto text-purple-600" />
              <p className="text-xs text-muted-foreground mt-2">Aggregating telemetry logs...</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
