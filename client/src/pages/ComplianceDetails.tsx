import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Shield, 
  ArrowLeft, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  AlertTriangle,
  RefreshCw
} from "lucide-react";
import { APP_TITLE, getLoginUrl } from "@/const";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Streamdown } from "streamdown";

export default function ComplianceDetails() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [, params] = useRoute("/business/:id/compliance");
  const businessId = params?.id ? parseInt(params.id) : 0;

  const { data: business, isLoading: businessLoading } = trpc.business.getById.useQuery(
    { id: businessId },
    { enabled: isAuthenticated && businessId > 0 }
  );

  const { data: latestScan, isLoading: scanLoading } = trpc.compliance.getLatest.useQuery(
    { businessProfileId: businessId },
    { enabled: isAuthenticated && businessId > 0 }
  );

  if (authLoading || businessLoading || scanLoading) {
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

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "compliant":
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case "non_compliant":
        return <AlertCircle className="h-5 w-5 text-red-600" />;
      case "partial":
        return <Clock className="h-5 w-5 text-yellow-600" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "compliant":
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Compliant</Badge>;
      case "non_compliant":
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Non-Compliant</Badge>;
      case "partial":
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">In Progress</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">Unknown</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "critical":
        return <Badge variant="destructive">Critical</Badge>;
      case "high":
        return <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-100">High</Badge>;
      case "medium":
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Medium</Badge>;
      default:
        return <Badge variant="outline">Low</Badge>;
    }
  };

  const groupedItems = latestScan?.items?.reduce((acc: any, item: any) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {}) || {};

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
          <h1 className="text-3xl font-bold mb-2">{business.businessName}</h1>
          <p className="text-muted-foreground">Compliance Analysis Results</p>
        </div>

        {!latestScan ? (
          <Card className="text-center py-16">
            <CardContent>
              <AlertCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Compliance Scan Available</h3>
              <p className="text-muted-foreground mb-6">
                Run your first compliance scan to get started
              </p>
              <Link href={`/business/${businessId}/scan`}>
                <Button size="lg">
                  <Shield className="h-4 w-4 mr-2" />
                  Run Compliance Scan
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Overall Score Card */}
            <Card className="border-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl mb-2">Overall Compliance Score</CardTitle>
                    <CardDescription>
                      Last scanned: {new Date(latestScan.createdAt).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <Link href={`/business/${businessId}/scan`}>
                    <Button variant="outline">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Run New Scan
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-8 mb-6">
                  <div className={`text-6xl font-bold ${getScoreColor(latestScan.overallScore)}`}>
                    {latestScan.overallScore}%
                  </div>
                  <div className="flex-1 space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Federal Compliance</span>
                        <span className="text-sm font-medium">{latestScan.federalScore}%</span>
                      </div>
                      <Progress value={latestScan.federalScore || 0} />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">State Compliance</span>
                        <span className="text-sm font-medium">{latestScan.stateScore}%</span>
                      </div>
                      <Progress value={latestScan.stateScore || 0} />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Local Compliance</span>
                        <span className="text-sm font-medium">{latestScan.localScore}%</span>
                      </div>
                      <Progress value={latestScan.localScore || 0} />
                    </div>
                  </div>
                </div>

                {/* Summary Stats */}
                <div className="grid grid-cols-3 gap-4 pt-6 border-t">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      <span className="text-3xl font-bold">
                        {latestScan.items?.filter((i: any) => i.status === "compliant").length || 0}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">Compliant</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <AlertCircle className="h-5 w-5 text-red-600" />
                      <span className="text-3xl font-bold">
                        {latestScan.items?.filter((i: any) => i.status === "non_compliant").length || 0}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">Non-Compliant</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <Clock className="h-5 w-5 text-yellow-600" />
                      <span className="text-3xl font-bold">
                        {latestScan.items?.filter((i: any) => i.status === "partial").length || 0}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">In Progress</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recommendations */}
            {latestScan.recommendations && (
              <Card>
                <CardHeader>
                  <CardTitle>AI Recommendations</CardTitle>
                  <CardDescription>Personalized guidance to improve your compliance</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm max-w-none">
                    <Streamdown>{latestScan.recommendations}</Streamdown>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Compliance Items by Category */}
            {Object.entries(groupedItems).map(([category, items]: [string, any]) => (
              <Card key={category}>
                <CardHeader>
                  <CardTitle>{category} Requirements</CardTitle>
                  <CardDescription>
                    {items.length} requirement{items.length !== 1 ? "s" : ""} identified
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {items.map((item: any) => (
                      <div key={item.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1">
                            {getStatusIcon(item.status)}
                            <div className="flex-1">
                              <h4 className="font-semibold mb-1">{item.requirement}</h4>
                              <p className="text-sm text-muted-foreground mb-3">{item.description}</p>
                              {item.actionSteps && (
                                <div className="bg-muted/50 rounded-md p-3 text-sm">
                                  <p className="font-medium mb-2">Action Steps:</p>
                                  <Streamdown>{item.actionSteps}</Streamdown>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col gap-2 items-end">
                            {getStatusBadge(item.status)}
                            {getPriorityBadge(item.priority)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
