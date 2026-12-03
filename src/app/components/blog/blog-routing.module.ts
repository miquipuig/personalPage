import { NgModule, inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterModule, Routes, UrlMatchResult, UrlSegment } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { BlogListComponent } from './blog-list.component';
import { BlogDetailComponent } from './blog-detail.component';
import { BlogService } from '../../services/blog.service';
import { guessLang, isBlogLang, pickLang } from '../../shared/blog-lang.util';

// /blog/<lang>: a single segment that is a language code. Language codes are
// reserved slugs, so this can never shadow an article.
export function langListMatcher(segments: UrlSegment[]): UrlMatchResult | null {
  return segments.length === 1 && isBlogLang(segments[0].path)
    ? { consumed: segments, posParams: { lang: segments[0] } }
    : null;
}

// /blog/<lang>/<slug>: the canonical article URL.
export function langPostMatcher(segments: UrlSegment[]): UrlMatchResult | null {
  return segments.length === 2 && isBlogLang(segments[0].path)
    ? { consumed: segments, posParams: { lang: segments[0], slug: segments[1] } }
    : null;
}

// /blog (the language-neutral hub, x-default for crawlers): send the reader
// on to the list in their language (remembered choice, else the browser's,
// else the newest post's), keeping filters such as ?tag=.
export const blogHubRedirect: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const router = inject(Router);
  const to = (lang: string) => router.createUrlTree(['/blog', lang], { queryParams: route.queryParams });
  return inject(BlogService).listPosts().pipe(
    map((res: any) => to(pickLang(res?.posts ?? []))),
    catchError(() => of(to(guessLang()))),
  );
};

const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [blogHubRedirect], component: BlogListComponent },
  { matcher: langListMatcher, component: BlogListComponent },
  { matcher: langPostMatcher, component: BlogDetailComponent },
  // Legacy /blog/<slug> (links shared before the language moved into the
  // path). The server answers these with a 301; inside the app the detail
  // page rewrites the address to the canonical URL.
  { path: ':slug', component: BlogDetailComponent },
  { path: '**', redirectTo: '' },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BlogRoutingModule { }
