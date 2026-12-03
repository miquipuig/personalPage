import { Component, OnInit } from '@angular/core';
import { BlogService } from '../../services/blog.service';
import { guessLang, listLink, pickLang, postLink, postsInLang } from '../../shared/blog-lang.util';

@Component({
  selector: 'app-empty-component',
  templateUrl: './empty-component.component.html',
  styleUrls: ['./empty-component.component.css'],
})
export class EmptyComponentComponent implements OnInit {
  isSectionActive = false;
  posts: any[] = [];
  // "See more" goes to the list in the same language as the teaser.
  moreLink: any[] = listLink(guessLang());
  readonly postLink = postLink;

  constructor(private blogService: BlogService) {}

  ngOnInit(): void {
    this.blogService.listPosts().subscribe({
      next: (res: any) => {
        // Latest posts in one language only (same choice as the blog index),
        // so translations of the same article never show side by side.
        const all: any[] = res?.posts ?? [];
        const lang = pickLang(all);
        this.posts = postsInLang(all, lang).slice(0, 3);
        this.moreLink = listLink(lang);
      },
      error: () => { this.posts = []; },
    });
    setTimeout(() => { this.isSectionActive = true; }, 50);
  }
}
