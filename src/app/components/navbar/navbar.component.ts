import { Component, EventEmitter, HostListener, Output } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from 'src/app/services/auth.service';
import { BlogService } from 'src/app/services/blog.service';
import { guessLang, listLink, pickLang } from 'src/app/shared/blog-lang.util';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {
  navbarMobile = false;
  classBiList = true;
  activeSection = '';
  classHeaderTop = false;
  sectionsList = ['/', 'about', 'resume', 'contact', 'blog'];
  fullRoute = '';
  userMenu = false;
  // "Blog" opens the list in the reader's current language (/blog/<lang>):
  // remembered choice, else the browser's, else the newest post's.
  // Evaluated on change detection, so it follows the remembered language as
  // soon as it changes (list switcher, opening a post); the array is cached
  // per language so routerLink doesn't see a new input every cycle.
  get blogLink(): any[] {
    const lang = this.blogPosts ? pickLang(this.blogPosts) : guessLang();
    if (this.blogLinkCache[1] !== lang) this.blogLinkCache = listLink(lang);
    return this.blogLinkCache;
  }
  private blogLinkCache: any[] = [];
  private blogPosts: any[] | null = null;
  @Output() scrollToSection = new EventEmitter<any>();


  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {

    if (this.activeSection != 'mickeyDino') {
      if (event.key === 'ArrowRight') {
        let currentIndex = this.sectionsList.findIndex(section => section === this.activeSection);
        // Si se presiona la flecha derecha, obtén la siguiente sección
        let nextSection = this.sectionsList[currentIndex + 1] || this.sectionsList[0];
        this.router.navigate([nextSection]);
      } else if (event.key === 'ArrowLeft') {
        let currentIndex = this.sectionsList.findIndex(section => section === this.activeSection);
        // Si se presiona la flecha izquierda, obtén la sección anterior
        let nextSection = this.sectionsList[currentIndex - 1] || this.sectionsList[this.sectionsList.length - 1];
        this.router.navigate([nextSection]);
      } else if (event.key === 'ArrowDown') {
        this.router.navigate(['mickeyDino']);
      }
    }
  }

  constructor(private router: Router, private route: ActivatedRoute, public auth: AuthService, private blog: BlogService) { }

  ngOnInit() {
    this.activeSection = '/';
    this.blog.listPosts().subscribe({
      next: (res: any) => { this.blogPosts = res?.posts ?? []; },
      error: () => {},
    });
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      const childRoute = this.route.firstChild as any;


      if (childRoute && childRoute.snapshot.url[0]) {
        this.setActiveSection(childRoute.snapshot.url[0].path);

        if(childRoute.snapshot._routerState){
          this.fullRoute=childRoute?.snapshot?._routerState.url;
        }
        console.log(childRoute?.snapshot?._routerState.url);

      } else {
        this.setActiveSection('/');
      }
    });
  }



  isSectionActive(section: string): boolean {
    return this.activeSection === section;
  }

  isFullRouteActive(section: string): boolean {
    return this.fullRoute === section;
  }
  navBarClick() {
    this.navbarMobile = !this.navbarMobile;
    this.classBiList = !this.classBiList;
  }

  setActiveSection(section: string) {

    if (this.navbarMobile) {
      this.navbarMobile = false;
      this.classBiList = !this.classBiList;
    }
    if (section != "/" && this.activeSection === "/") {
      this.classHeaderTop = true;
      setTimeout((a: any) => {
        this.activeSection = section;
        this.activeSection = section;
        this.scrollToSection.emit(section);
      }, 500);


    } else if (section != "/") {
      this.classHeaderTop = true;
      this.activeSection = section;
      this.activeSection = section;

      this.scrollToSection.emit(section)

    } else {
      this.classHeaderTop = false;
      this.activeSection = section;
      this.activeSection = section;
      this.scrollToSection.emit(section)

    }
  }
}
