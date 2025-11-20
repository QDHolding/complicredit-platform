import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Shield, Plus, Building2, AlertCircle, CheckCircle2, Clock, ArrowRight } from "lucide-react";
import { APP_TITLE, getLoginUrl } from "@/const";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState } from "react";

export default function Dashboard() {
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();
  const [, setLocation] = useLocation();

  const { data: businesses, isLoading: businessesLoading } = trpc.business.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  if (authLoading) {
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

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Excellent</Badge>;
    if (score >= 60) return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Good</Badge>;
    return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Needs Attention</Badge>;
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
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">Welcome, {user?.name || user?.email}</span>
            <Button variant="outline" onClick={() => logout()}>
              Sign Out
            </Button>
          </div>
        </div>
      </nav>

      <main className="container py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Compliance Dashboard</h1>
            <p className="text-muted-foreground">Manage your business compliance and credit building</p>
          </div>
          <Link href="/business/new">
            <Button size="lg">
              <Plus className="h-4 w-4 mr-2" />
              Add Business
            </Button>
          </Link>
        </div>

        {businessesLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : businesses && businesses.length > 0 ? (
          <div className="grid gap-6">
            {businesses.map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </div>
        ) : (
          <Card className="text-center py-16">
            <CardContent>
              <Building2 className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Businesses Yet</h3>
              <p className="text-muted-foreground mb-6">
                Add your first business to start analyzing compliance requirements
              </p>
              <Link href="/business/new">
                <Button size="lg">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Business
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}

function BusinessCard({ business }: { business: any }) {
  const { data: latestScan, isLoading: scanLoading } = trpc.compliance.getLatest.useQuery(
    { businessProfileId: business.id },
    { enabled: !!business.id }
  );

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Excellent</Badge>;
    if (score >= 60) return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Good</Badge>;
    return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Needs Attention</Badge>;
  };

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-2xl mb-2">{business.businessName}</CardTitle>
            <CardDescription className="flex flex-wrap gap-2 text-base">
              {business.entityType && <span>• {business.entityType}</span>}
              {business.industry && <span>• {business.industry}</span>}
              {business.state && <span>• {business.city}, {business.state}</span>}
            </CardDescription>
          </div>
          <Building2 className="h-8 w-8 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        {scanLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : latestScan ? (
          <div className="space-y-6">
            {/* Overall Score */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Overall Compliance Score</p>
                <div className="flex items-center gap-3">
                  <span className={`text-4xl font-bold ${getScoreColor(latestScan.overallScore)}`}>
                    {latestScan.overallScore}%
                  </span>
                  {getScoreBadge(latestScan.overallScore)}
                </div>
              </div>
            </div>

            {/* Score Breakdown */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Federal</p>
                <div className="flex items-center gap-2">
                  <Progress value={latestScan.federalScore || 0} className="flex-1" />
                  <span className="text-sm font-medium">{latestScan.federalScore}%</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">State</p>
                <div className="flex items-center gap-2">
                  <Progress value={latestScan.stateScore || 0} className="flex-1" />
                  <span className="text-sm font-medium">{latestScan.stateScore}%</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Local</p>
                <div className="flex items-center gap-2">
                  <Progress value={latestScan.localScore || 0} className="flex-1" />
                  <span className="text-sm font-medium">{latestScan.localScore}%</span>
                </div>
              </div>
            </div>

            {/* Compliance Items Summary */}
            {latestScan.items && latestScan.items.length > 0 && (
              <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold">
                      {latestScan.items.filter((i: any) => i.status === "compliant").length}
                    </p>
                    <p className="text-xs text-muted-foreground">Compliant</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  <div>
                    <p className="text-2xl font-bold">
                      {latestScan.items.filter((i: any) => i.status === "non_compliant").length}
                    </p>
                    <p className="text-xs text-muted-foreground">Non-Compliant</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-yellow-600" />
                  <div>
                    <p className="text-2xl font-bold">
                      {latestScan.items.filter((i: any) => i.status === "partial").length}
                    </p>
                    <p className="text-xs text-muted-foreground">In Progress</p>
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Link href={`/business/${business.id}/compliance`}>
                <Button className="flex-1">
                  View Details
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
              <Link href={`/business/${business.id}/scan`}>
                <Button variant="outline">Run New Scan</Button>
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-3">
              <Link href={`/business/${business.id}/documents`}>
                <Button variant="outline" className="w-full">
                  Documents
                </Button>
              </Link>
              <Link href={`/business/${business.id}/credit`}>
                <Button variant="outline" className="w-full">
                  Credit Builder
                </Button>
              </Link>
              <Link href={`/business/${business.id}/recommendations`}>
                <Button variant="outline" className="w-full">
                  Funding
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground mb-4">No compliance scan available</p>
            <Link href={`/business/${business.id}/scan`}>
              <Button>
                <Shield className="h-4 w-4 mr-2" />
                Run First Compliance Scan
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
