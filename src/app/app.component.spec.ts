import { TestBed } from "@angular/core/testing";
import { RouterTestingModule } from "@angular/router/testing";
import { AppComponent } from "./app.component";
import { TitleService } from "./service/title.service";

describe("AppComponent", () => {
  let titleService: jasmine.SpyObj<TitleService>;

  beforeEach(async () => {
    titleService = jasmine.createSpyObj<TitleService>("TitleService", ["init"]);

    await TestBed.configureTestingModule({
      imports: [AppComponent, RouterTestingModule],
      providers: [{ provide: TitleService, useValue: titleService }],
    }).compileComponents();
  });

  it("should create the app", () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it("should have the expected title", () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.title).toEqual("Kelechi K. Ugoh");
  });

  it("should initialize title service and show preloader initially", () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(titleService.init).toHaveBeenCalled();
    expect(compiled.querySelector(".preloader")).not.toBeNull();
  });
});
