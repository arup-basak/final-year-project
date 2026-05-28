import { NotFound } from "@repo/ui/components/not-found"

export default function NotFoundPage() {
  return (
    <NotFound
      title="Dashboard Not Found"
      description="The dashboard route you're looking for doesn't exist. Check the URL or navigate back to the overview."
      homeHref="/"
    />
  )
}
