import { ComponentFixture, TestBed } from "@angular/core/testing";

import { ContactComponent } from "./contact.component";

describe("ContactComponent", () => {
  let component: ContactComponent;
  let fixture: ComponentFixture<ContactComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContactComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ContactComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should render a contact form with key inquiry fields", () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector("input[placeholder='First Name*']")).not.toBeNull();
    expect(el.querySelector("input[placeholder='Last Name*']")).not.toBeNull();
    expect(el.querySelector("input[placeholder='Email Address*']")).not.toBeNull();
    expect(el.querySelector("input[placeholder='Subject*']")).not.toBeNull();
    expect(el.querySelector("textarea[placeholder='How can we help you?*']")).not.toBeNull();
  });
});
