import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import { APP_TITLE, getLoginUrl } from "@/const";
import { Link, useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";

export default function ComplianceScan() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [, params] = useRoute("/business/:id/scan");
  const [, setLocation] = useLocation();
  const businessId = params?.id ? parseInt(params.id) : 0;

  const { data: business, isLoading: businessLoading } = trpc.business.getById.useQuery(
    { id: businessId },
    { enabled: isAuthenticated && businessId > 0 }
  );

  const scanMutation = trpc.compliance.scan.useMutation({
    onSuccess: (data) => {
      toast.success("Compliance scan completed successfully!");
      setLocation(`/business/${businessId}/compliance`);
    },
    onError: (error) => {
      toast.error("Failed to run compliance scan: " + error.message);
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

  const handleRunScan = () => {
    scanMutation.mutate({ businessProfileId: businessId });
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

      <main className="container py-8 max-w-4xl">
        <Link href="/dashboard">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Run Compliance Scan</CardTitle>
            <CardDescription>
              AI-powered analysis of compliance requirements for {business.businessName}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Business Summary */}
            <div className="bg-muted/50 rounded-lg p-6 space-y-3">
              <h3 className="font-semibold text-lg">Business Information</h3>
              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Name:</span>
                  <span className="ml-2 font-medium">{business.businessName}</span>
                </div>
                {business.entityType && (
                  <div>
                    <span className="text-muted-foreground">Entity Type:</span>
                    <span className="ml-2 font-medium">{business.entityType}</span>
                  </div>
                )}
                {business.industry && (
                  <div>
                    <span className="text-muted-foreground">Industry:</span>
                    <span className="ml-2 font-medium">{business.industry}</span>
                  </div>
                )}
                {business.state && (
                  <div>
                    <span className="text-muted-foreground">Location:</span>
                    <span className="ml-2 font-medium">{business.city}, {business.state}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Scan Process */}
            {scanMutation.isPending ? (
              <div className="text-center py-12">
                <Loader2 className="h-16 w-16 animate-spin text-primary mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Analyzing Compliance Requirements...</h3>
                <p className="text-muted-foreground mb-6">
                  Our AI is scanning thousands of federal, state, and local requirements
                </p>
                <div className="max-w-md mx-auto space-y-3 text-left">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <span className="text-sm">Analyzing federal requirements</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <span className="text-sm">Checking state-specific regulations</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    <span className="text-sm">Evaluating local compliance needs</span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* What will be analyzed */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">What We'll Analyze</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="flex gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Shield className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">Federal Requirements</p>
                        <p className="text-sm text-muted-foreground">
                          Tax compliance, labor laws, industry regulations
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Shield className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">State Requirements</p>
                        <p className="text-sm text-muted-foreground">
                          Business registration, state taxes, licenses
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Shield className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">Local Requirements</p>
                        <p className="text-sm text-muted-foreground">
                          Business licenses, zoning, local permits
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Shield className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">Industry-Specific</p>
                        <p className="text-sm text-muted-foreground">
                          Regulations based on your NAICS code
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Button */}
                <div className="pt-4">
                  <Button size="lg" onClick={handleRunScan} className="w-full">
                    <Shield className="h-5 w-5 mr-2" />
                    Start Compliance Scan
                  </Button>
                  <p className="text-sm text-muted-foreground text-center mt-3">
                    This typically takes 10-30 seconds
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
