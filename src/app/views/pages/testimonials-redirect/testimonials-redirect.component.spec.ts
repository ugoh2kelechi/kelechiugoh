import { TestimonialsRedirectComponent } from "./testimonials-redirect.component";

describe("TestimonialsRedirectComponent", () => {
  it("should redirect to about testimonials fragment on init", () => {
    const router = {
      navigate: jasmine.createSpy("navigate"),
    } as any;

    const component = new TestimonialsRedirectComponent(router);
    component.ngOnInit();

    expect(router.navigate).toHaveBeenCalledWith(["/about"], {
      fragment: "testimonials",
      replaceUrl: true,
    });
  });
});
