import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Shield, 
  ArrowLeft, 
  ExternalLink,
  TrendingUp,
  DollarSign,
  Building2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Target,
  Sparkles
} from "lucide-react";
import { APP_TITLE, getLoginUrl } from "@/const";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function Recommendations() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [, params] = useRoute("/business/:id/recommendations");
  const businessId = params?.id ? parseInt(params.id) : 0;

  const { data: business, isLoading: businessLoading } = trpc.business.getById.useQuery(
    { id: businessId },
    { enabled: isAuthenticated && businessId > 0 }
  );

  const { data: vendorRecs, isLoading: vendorsLoading } = 
    trpc.recommendations.getVendorRecommendations.useQuery(
      { businessProfileId: businessId },
      { enabled: isAuthenticated && businessId > 0 }
    );

  const { data: fundingRecs, isLoading: fundingLoading } = 
    trpc.recommendations.getFundingRecommendations.useQuery(
      { businessProfileId: businessId },
      { enabled: isAuthenticated && businessId > 0 }
    );

  const { data: nextVendor, isLoading: nextVendorLoading } = 
    trpc.recommendations.getNextVendor.useQuery(
      { businessProfileId: businessId },
      { enabled: isAuthenticated && businessId > 0 }
    );

  const recordApprovalMutation = trpc.credit.recordApproval.useMutation({
    onSuccess: () => {
      toast.success("Application recorded!");
    },
    onError: (error) => {
      toast.error("Failed to record application: " + error.message);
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

  const getConfidenceColor = (score: number) => {
    if (score >= 80) return "text-green-600 bg-green-50";
    if (score >= 60) return "text-blue-600 bg-blue-50";
    if (score >= 40) return "text-yellow-600 bg-yellow-50";
    return "text-red-600 bg-red-50";
  };

  const getConfidenceLabel = (score: number) => {
    if (score >= 80) return "High";
    if (score >= 60) return "Good";
    if (score >= 40) return "Moderate";
    return "Low";
  };

  const handleApply = (vendorId: number, vendorName: string) => {
    recordApprovalMutation.mutate({
      businessProfileId: businessId,
      vendorId,
      status: "pending",
    });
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

      <main className="container py-8 max-w-7xl">
        <Link href="/dashboard">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Vendor & Funding Recommendations</h1>
          <p className="text-muted-foreground">
            AI-powered recommendations for {business.businessName}
          </p>
        </div>

        {/* Next Recommended Vendor */}
        {nextVendor && (
          <Card className="mb-6 border-2 border-primary">
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-5 w-5 text-primary" />
                <Badge variant="default">Recommended for You</Badge>
              </div>
              <CardTitle className="text-2xl">{nextVendor.vendor.name}</CardTitle>
              <CardDescription>{nextVendor.vendor.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div>
                    <div className="text-sm font-medium mb-1">Confidence Score</div>
                    <div className={`text-3xl font-bold ${getConfidenceColor(nextVendor.confidenceScore).split(' ')[0]}`}>
                      {nextVendor.confidenceScore}%
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {getConfidenceLabel(nextVendor.confidenceScore)} approval probability
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium mb-1">Credit Limit</div>
                    <div className="text-lg">{nextVendor.vendor.creditLimit}</div>
                  </div>
                  <div>
                    <div className="text-sm font-medium mb-1">Category</div>
                    <Badge variant="outline">{nextVendor.vendor.category}</Badge>
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="text-sm font-medium mb-2">Why This Vendor?</div>
                    <p className="text-sm text-muted-foreground">{nextVendor.reasoning}</p>
                  </div>
                  <div>
                    <div className="text-sm font-medium mb-2">Benefits</div>
                    <p className="text-sm text-muted-foreground">{nextVendor.vendor.benefits}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      className="flex-1"
                      onClick={() => window.open(nextVendor.vendor.applicationUrl, "_blank")}
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Apply Now
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleApply(nextVendor.vendor.id, nextVendor.vendor.name)}
                      disabled={recordApprovalMutation.isPending}
                    >
                      {recordApprovalMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Track Application"
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="vendors" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="vendors">
              <Building2 className="h-4 w-4 mr-2" />
              Vendors
            </TabsTrigger>
            <TabsTrigger value="funding">
              <DollarSign className="h-4 w-4 mr-2" />
              Funding
            </TabsTrigger>
          </TabsList>

          {/* Vendors Tab */}
          <TabsContent value="vendors" className="space-y-4">
            {vendorsLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-12 w-12 animate-spin text-muted-foreground" />
              </div>
            ) : vendorRecs && vendorRecs.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {vendorRecs.map((rec: any) => (
                  <Card key={rec.vendor.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg mb-1">{rec.vendor.name}</CardTitle>
                          <CardDescription className="text-sm">
                            {rec.vendor.description}
                          </CardDescription>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-sm font-semibold ${getConfidenceColor(rec.confidenceScore)}`}>
                          {rec.confidenceScore}%
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2 text-sm">
                        {rec.meetsRequirements ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-yellow-600" />
                        )}
                        <span className="text-muted-foreground">{rec.reasoning}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-muted-foreground">Credit Limit:</span>
                          <div className="font-medium">{rec.vendor.creditLimit}</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Category:</span>
                          <div className="font-medium">{rec.vendor.category}</div>
                        </div>
                      </div>
                      <div className="text-sm">
                        <span className="text-muted-foreground">Benefits:</span>
                        <p className="mt-1">{rec.vendor.benefits}</p>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => window.open(rec.vendor.applicationUrl, "_blank")}
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Apply
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleApply(rec.vendor.id, rec.vendor.name)}
                          disabled={recordApprovalMutation.isPending}
                        >
                          Track
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Target className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">No vendor recommendations available</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Complete your compliance scan to get personalized recommendations
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Funding Tab */}
          <TabsContent value="funding" className="space-y-4">
            {fundingLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-12 w-12 animate-spin text-muted-foreground" />
              </div>
            ) : fundingRecs && fundingRecs.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {fundingRecs.map((rec: any) => (
                  <Card key={rec.opportunity.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <CardTitle className="text-lg">{rec.opportunity.name}</CardTitle>
                            <Badge variant="secondary">{rec.opportunity.type}</Badge>
                          </div>
                          <CardDescription className="text-sm">
                            {rec.opportunity.description}
                          </CardDescription>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-sm font-semibold ${getConfidenceColor(rec.confidenceScore)}`}>
                          {rec.confidenceScore}%
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2 text-sm">
                        {rec.meetsRequirements ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-yellow-600" />
                        )}
                        <span className="text-muted-foreground">{rec.reasoning}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-muted-foreground">Amount:</span>
                          <div className="font-medium">{rec.opportunity.amount}</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Provider:</span>
                          <div className="font-medium">{rec.opportunity.provider}</div>
                        </div>
                      </div>
                      {rec.opportunity.deadline && (
                        <div className="text-sm">
                          <span className="text-muted-foreground">Deadline:</span>
                          <div className="font-medium">{rec.opportunity.deadline}</div>
                        </div>
                      )}
                      <div className="text-sm">
                        <span className="text-muted-foreground">Benefits:</span>
                        <p className="mt-1">{rec.opportunity.benefits}</p>
                      </div>
                      <Button
                        size="sm"
                        className="w-full"
                        onClick={() => window.open(rec.opportunity.applicationUrl, "_blank")}
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Learn More & Apply
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <DollarSign className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">No funding opportunities available</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Complete your business profile to get personalized funding recommendations
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
