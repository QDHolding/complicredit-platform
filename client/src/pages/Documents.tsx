import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Shield, 
  ArrowLeft, 
  FileText, 
  Download, 
  RefreshCw, 
  Plus,
  Loader2,
  CheckCircle2
} from "lucide-react";
import { APP_TITLE, getLoginUrl } from "@/const";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useState } from "react";
import { Streamdown } from "streamdown";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const DOCUMENT_TYPES = [
  {
    id: "operating_agreement",
    title: "Operating Agreement",
    description: "Legal agreement outlining ownership and operating procedures",
    icon: FileText,
    color: "text-blue-600",
  },
  {
    id: "bylaws",
    title: "Corporate Bylaws",
    description: "Rules and procedures for corporate governance",
    icon: FileText,
    color: "text-purple-600",
  },
  {
    id: "boir_filing",
    title: "BOIR Filing Packet",
    description: "Beneficial Ownership Information Report for FinCEN compliance",
    icon: FileText,
    color: "text-green-600",
  },
  {
    id: "terms_of_service",
    title: "Terms of Service",
    description: "Legal terms governing use of your website or platform",
    icon: FileText,
    color: "text-orange-600",
  },
  {
    id: "privacy_policy",
    title: "Privacy Policy",
    description: "GDPR and CCPA compliant privacy policy",
    icon: FileText,
    color: "text-red-600",
  },
  {
    id: "funding_package",
    title: "Funding Package",
    description: "Comprehensive documentation for investor presentations",
    icon: FileText,
    color: "text-indigo-600",
  },
];

export default function Documents() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [, params] = useRoute("/business/:id/documents");
  const businessId = params?.id ? parseInt(params.id) : 0;
  const [selectedDoc, setSelectedDoc] = useState<any>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);

  const { data: business, isLoading: businessLoading } = trpc.business.getById.useQuery(
    { id: businessId },
    { enabled: isAuthenticated && businessId > 0 }
  );

  const { data: documents, isLoading: documentsLoading, refetch } = trpc.documents.list.useQuery(
    { businessProfileId: businessId },
    { enabled: isAuthenticated && businessId > 0 }
  );

  const generateMutation = trpc.documents.generate.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.title} generated successfully!`);
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to generate document: " + error.message);
    },
  });

  const regenerateMutation = trpc.documents.regenerate.useMutation({
    onSuccess: () => {
      toast.success("Document regenerated with updated information!");
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to regenerate document: " + error.message);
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

  const handleGenerate = (documentType: string) => {
    generateMutation.mutate({
      businessProfileId: businessId,
      documentType: documentType as any,
    });
  };

  const handleRegenerate = (documentId: number) => {
    regenerateMutation.mutate({ documentId });
  };

  const handleView = (doc: any) => {
    setSelectedDoc(doc);
    setViewDialogOpen(true);
  };

  const handleDownload = (doc: any) => {
    // Create a blob from the markdown content
    const blob = new Blob([doc.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.title.replace(/\s+/g, "_")}_v${doc.version}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Document downloaded!");
  };

  const getDocumentForType = (typeId: string) => {
    return documents?.find((doc) => doc.documentType === typeId);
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
          <h1 className="text-3xl font-bold mb-2">Legal Documents</h1>
          <p className="text-muted-foreground">
            Generate and manage legal documents for {business.businessName}
          </p>
        </div>

        {documentsLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {DOCUMENT_TYPES.map((docType) => {
              const existingDoc = getDocumentForType(docType.id);
              const Icon = docType.icon;
              const isGenerating =
                generateMutation.isPending &&
                generateMutation.variables?.documentType === docType.id;
              const isRegenerating =
                regenerateMutation.isPending &&
                existingDoc &&
                regenerateMutation.variables?.documentId === existingDoc.id;

              return (
                <Card key={docType.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex gap-3 flex-1">
                        <div className={`h-12 w-12 rounded-lg bg-muted flex items-center justify-center ${docType.color}`}>
                          <Icon className="h-6 w-6" />
                        </div>
                        <div className="flex-1">
                          <CardTitle className="text-lg mb-1">{docType.title}</CardTitle>
                          <CardDescription>{docType.description}</CardDescription>
                        </div>
                      </div>
                      {existingDoc && (
                        <Badge variant="outline">v{existingDoc.version}</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {existingDoc ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                          Generated {new Date(existingDoc.createdAt).toLocaleDateString()}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleView(existingDoc)}
                            className="flex-1"
                          >
                            <FileText className="h-4 w-4 mr-2" />
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDownload(existingDoc)}
                            className="flex-1"
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRegenerate(existingDoc.id)}
                            disabled={isRegenerating}
                          >
                            {isRegenerating ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        onClick={() => handleGenerate(docType.id)}
                        disabled={isGenerating}
                        className="w-full"
                      >
                        {isGenerating ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4 mr-2" />
                            Generate Document
                          </>
                        )}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      {/* View Document Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedDoc?.title}</DialogTitle>
            <DialogDescription>
              Version {selectedDoc?.version} • Generated{" "}
              {selectedDoc && new Date(selectedDoc.createdAt).toLocaleDateString()}
            </DialogDescription>
          </DialogHeader>
          <div className="prose prose-sm max-w-none">
            {selectedDoc && <Streamdown>{selectedDoc.content}</Streamdown>}
          </div>
          <div className="flex gap-2 pt-4">
            <Button onClick={() => handleDownload(selectedDoc)} className="flex-1">
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
            <Button
              variant="outline"
              onClick={() => handleRegenerate(selectedDoc.id)}
              className="flex-1"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Regenerate
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
