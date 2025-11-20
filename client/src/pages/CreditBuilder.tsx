import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Shield, 
  ArrowLeft, 
  TrendingUp, 
  Award,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  Upload,
  Target
} from "lucide-react";
import { APP_TITLE, getLoginUrl } from "@/const";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useState } from "react";

const TIER_INFO = {
  starter: { label: "Starter", color: "bg-gray-500", icon: "🌱" },
  intermediate: { label: "Intermediate", color: "bg-blue-500", icon: "🚀" },
  advanced: { label: "Advanced", color: "bg-purple-500", icon: "⭐" },
  expert: { label: "Expert", color: "bg-yellow-500", icon: "👑" },
};

export default function CreditBuilder() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [, params] = useRoute("/business/:id/credit");
  const businessId = params?.id ? parseInt(params.id) : 0;
  const [creditData, setCreditData] = useState("");

  const { data: business, isLoading: businessLoading } = trpc.business.getById.useQuery(
    { id: businessId },
    { enabled: isAuthenticated && businessId > 0 }
  );

  const { data: readiness, isLoading: readinessLoading, refetch: refetchReadiness } = 
    trpc.credit.getReadiness.useQuery(
      { businessProfileId: businessId },
      { enabled: isAuthenticated && businessId > 0 }
    );

  const { data: approvals, isLoading: approvalsLoading, refetch: refetchApprovals } = 
    trpc.credit.getApprovals.useQuery(
      { businessProfileId: businessId },
      { enabled: isAuthenticated && businessId > 0 }
    );

  const calculateMutation = trpc.credit.calculateReadiness.useMutation({
    onSuccess: () => {
      toast.success("Credit Readiness Score calculated!");
      refetchReadiness();
    },
    onError: (error) => {
      toast.error("Failed to calculate score: " + error.message);
    },
  });

  const uploadMutation = trpc.credit.uploadReport.useMutation({
    onSuccess: () => {
      toast.success("Credit report uploaded and analyzed!");
      setCreditData("");
      calculateMutation.mutate({ businessProfileId: businessId });
    },
    onError: (error) => {
      toast.error("Failed to upload report: " + error.message);
    },
  });

  if (authLoading || businessLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = getLoginUrl();
    return null;
  }

  if (!business) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">Business not found</p>
            <Link href="/dashboard">
              <Button className="w-full mt-4">Back to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleUpload = () => {
    if (!creditData.trim()) {
      toast.error("Please enter credit report data");
      return;
    }

    uploadMutation.mutate({
      businessProfileId: businessId,
      reportType: "manual",
      reportData: creditData,
    });
  };

  const tierInfo = readiness?.tier ? TIER_INFO[readiness.tier] : TIER_INFO.starter;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case "pending":
      case "in_progress":
        return <Clock className="h-5 w-5 text-yellow-600" />;
      case "rejected":
        return <XCircle className="h-5 w-5 text-red-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Navigation */}
      <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/">
            <a className="flex items-center gap-2 cursor-pointer">
              <Shield className="h-6 w-6 text-primary" />
              <span className="font-bold text-xl">{APP_TITLE}</span>
            </a>
          </Link>
        </div>
      </nav>

      <main className="container py-8 max-w-6xl">
        <Link href="/dashboard">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Business Credit Builder</h1>
          <p className="text-muted-foreground">
            Track your credit journey and build business credit with {business.businessName}
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column - Credit Readiness */}
          <div className="lg:col-span-2 space-y-6">
            {/* Credit Readiness Score */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Credit Readiness Score</CardTitle>
                    <CardDescription>Your overall business credit readiness</CardDescription>
                  </div>
                  {!readiness && (
                    <Button
                      onClick={() => calculateMutation.mutate({ businessProfileId: businessId })}
                      disabled={calculateMutation.isPending}
                    >
                      {calculateMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Calculate Score"
                      )}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {readinessLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : readiness ? (
                  <div className="space-y-6">
                    {/* Overall Score */}
                    <div className="text-center">
                      <div className="text-6xl font-bold text-primary mb-2">
                        {readiness.overallScore}
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <Badge className={tierInfo.color}>
                          {tierInfo.icon} {tierInfo.label}
                        </Badge>
                      </div>
                    </div>

                    {/* Score Breakdown */}
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span>Compliance</span>
                          <span className="font-medium">{readiness.complianceScore}/100</span>
                        </div>
                        <Progress value={readiness.complianceScore || 0} />
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span>Credit History</span>
                          <span className="font-medium">{readiness.creditHistoryScore}/100</span>
                        </div>
                        <Progress value={readiness.creditHistoryScore || 0} />
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span>Business Age</span>
                          <span className="font-medium">{readiness.businessAgeScore}/100</span>
                        </div>
                        <Progress value={readiness.businessAgeScore || 0} />
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span>Revenue</span>
                          <span className="font-medium">{readiness.revenueScore}/100</span>
                        </div>
                        <Progress value={readiness.revenueScore || 0} />
                      </div>
                    </div>

                    {/* Factors */}
                    {readiness.factors && readiness.factors.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-2">Key Factors</h4>
                        <ul className="space-y-1 text-sm text-muted-foreground">
                          {readiness.factors.map((factor: string, idx: number) => (
                            <li key={idx}>• {factor}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Recommendations */}
                    {readiness.recommendations && readiness.recommendations.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-2">Recommendations</h4>
                        <ul className="space-y-1 text-sm text-muted-foreground">
                          {readiness.recommendations.map((rec: string, idx: number) => (
                            <li key={idx}>• {rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => calculateMutation.mutate({ businessProfileId: businessId })}
                      disabled={calculateMutation.isPending}
                    >
                      {calculateMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <TrendingUp className="h-4 w-4 mr-2" />
                      )}
                      Recalculate Score
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Target className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No credit readiness score calculated yet</p>
                    <p className="text-sm mt-2">Click "Calculate Score" to get started</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Vendor Approval Timeline */}
            <Card>
              <CardHeader>
                <CardTitle>Vendor Approval Timeline</CardTitle>
                <CardDescription>Track your vendor credit applications</CardDescription>
              </CardHeader>
              <CardContent>
                {approvalsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : approvals && approvals.length > 0 ? (
                  <div className="space-y-4">
                    {approvals.map((approval: any) => (
                      <div
                        key={approval.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          {getStatusIcon(approval.status)}
                          <div>
                            <div className="font-medium">Vendor #{approval.vendorId}</div>
                            <div className="text-sm text-muted-foreground">
                              Applied {new Date(approval.appliedAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge
                            variant={
                              approval.status === "approved"
                                ? "default"
                                : approval.status === "rejected"
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {approval.status}
                          </Badge>
                          {approval.creditLimit && (
                            <div className="text-sm text-muted-foreground mt-1">
                              ${approval.creditLimit.toLocaleString()} limit
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Award className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No vendor applications yet</p>
                    <p className="text-sm mt-2">Visit the Recommendations page to get started</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Upload Credit Report */}
          <div>
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Upload Credit Report
                </CardTitle>
                <CardDescription>
                  Paste your credit report data for AI analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <textarea
                  className="w-full h-64 p-3 border rounded-md text-sm"
                  placeholder="Paste your business credit report data here...&#10;&#10;Include information like:&#10;- Credit score&#10;- Payment history&#10;- Credit utilization&#10;- Public records&#10;- Trade lines"
                  value={creditData}
                  onChange={(e) => setCreditData(e.target.value)}
                />
                <Button
                  onClick={handleUpload}
                  disabled={uploadMutation.isPending || !creditData.trim()}
                  className="w-full"
                >
                  {uploadMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload & Analyze
                    </>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground">
                  Your data is securely stored and analyzed by AI to extract credit metrics
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
